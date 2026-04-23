import logging
from datetime import date

from openai import AzureOpenAI, OpenAIError
from pydantic import ValidationError

from .config import settings
from .schemas import ItineraryResponse, ParsedPrompt, TripRequest

logger = logging.getLogger(__name__)

_client = AzureOpenAI(
    api_key=settings.azure_openai_api_key,
    azure_endpoint=settings.azure_openai_endpoint,
    api_version=settings.azure_openai_api_version,
)


SYSTEM_PROMPT = """Expert travel planner. Return a single JSON object matching this exact shape:

{
  "destination": string,
  "origin": string|null,
  "start_date": "YYYY-MM-DD",
  "end_date": "YYYY-MM-DD",
  "currency": string,
  "plans": [                 // EXACTLY 3, in this order: budget, balanced, luxury
    {
      "tier": "budget"|"balanced"|"luxury",
      "summary": string,
      "total_estimated_cost": number,
      "highlights": [string, ...],
      "days": [               // one per day from start_date..end_date inclusive (day 1 = start_date)
        {
          "day": int,
          "date": "YYYY-MM-DD",
          "morning":   [{"title": string, "description": string, "estimated_cost": number, "duration_minutes": int}, ...],
          "afternoon": [...],
          "evening":   [...],
          "accommodation": string|null,
          "transport_notes": string|null
        }
      ]
    }
  ],
  "travel_options": [        // EXACTLY 3
    {
      "label": "cheapest"|"fastest"|"premium",
      "mode": "flight"|"train"|"bus"|"car"|"ferry"|"rideshare"|"other",
      "provider": string,
      "estimated_price": number,
      "duration_minutes": int,
      "notes": string|null
    }
  ],
  "accommodation_options": [ // EXACTLY 3
    {
      "label": "cheapest"|"comfort"|"luxury",
      "name": string,
      "type": "hostel"|"guesthouse"|"hotel"|"apartment"|"resort"|"villa"|"other",
      "estimated_price_per_night": number,
      "total_estimated_price": number,
      "rating": number|null,
      "neighborhood": string|null,
      "notes": string|null
    }
  ]
}

Tier character:
- "budget": hostels/guesthouses, transit, street food.
- "balanced": mid-range hotels, mix of popular + off-beat activities.
- "luxury": 5-star stays, private transport, fine dining.

Travel labels: cheapest = lowest price; fastest = shortest door-to-door duration; premium = comfort/business. Travel prices are per person round-trip.

Accommodation labels: cheapest = hostel/budget; comfort = 3-4 star hotel; luxury = 5-star resort. Accommodation prices are for the whole group. rating is 0 to 5.

Rules:
- Every date from start_date..end_date inclusive MUST appear in each plan's days array, in order.
- Dates are strict ISO YYYY-MM-DD strings.
- Each day has at least one activity across morning/afternoon/evening.
- All prices and costs are numbers in the requested currency (no symbols). Activities + lodging ≈ plan.total_estimated_cost.
- No commentary, no markdown, no backticks. Return JSON only."""


def _build_user_prompt(req: TripRequest) -> str:
    days = (req.end_date - req.start_date).days + 1
    origin = req.origin or "unspecified"
    interests = ", ".join(req.interests) if req.interests else "none"
    notes = req.notes or "none"
    # Compact single-block prompt — fewer tokens = faster first byte
    return (
        f"Destination: {req.destination} | Origin: {origin} | "
        f"{req.start_date.isoformat()}→{req.end_date.isoformat()} ({days}d) | "
        f"{req.travelers} travelers | Budget: {req.budget} {req.currency} | "
        f"Transport: {req.transport} | Pace: {req.pace} | "
        f"Interests: {interests} | Notes: {notes}"
    )


def _response_schema() -> dict:
    """Build the json_schema response_format payload from the Pydantic model."""
    return {
        "name": "ItineraryResponse",
        "schema": ItineraryResponse.model_json_schema(),
    }


def generate_itinerary(req: TripRequest) -> ItineraryResponse:
    """Call Azure OpenAI and return a validated ItineraryResponse.

    Tries json_schema strict mode first, falls back to json_object, and retries once
    with the validation error fed back to the model if parsing fails.
    """
    user_prompt = _build_user_prompt(req)
    messages = [
        {"role": "system", "content": SYSTEM_PROMPT},
        {"role": "user", "content": user_prompt},
    ]

    def _call(response_format: dict, *, temperature: float = 0.6) -> str:
        completion = _client.chat.completions.create(
            model=settings.azure_openai_deployment,
            messages=messages,
            response_format=response_format,
            temperature=temperature,
        )
        return completion.choices[0].message.content or "{}"

    # Primary: json_schema strict mode — guarantees schema-valid JSON.
    # Fallback: json_object (used when the deployment doesn't support json_schema).
    try:
        raw = _call({"type": "json_schema", "json_schema": _response_schema()})
    except OpenAIError as e:
        logger.warning("json_schema mode unsupported, falling back to json_object: %s", e)
        raw = _call({"type": "json_object"})

    try:
        return ItineraryResponse.model_validate_json(raw)
    except ValidationError as ve:
        logger.warning("Initial itinerary validation failed, retrying once: %s", ve)
        messages.append({"role": "assistant", "content": raw})
        messages.append(
            {
                "role": "user",
                "content": (
                    f"Your previous JSON failed validation with these errors:\n{ve}\n"
                    "Reply again with corrected JSON matching the schema exactly."
                ),
            }
        )
        raw = _call({"type": "json_object"}, temperature=0.3)
        return ItineraryResponse.model_validate_json(raw)


# ----------------------------- Prompt parsing ------------------------------

PARSE_SYSTEM_PROMPT = """Parse the trip query into JSON with these keys:
destination (string|null), origin (string|null),
start_date (YYYY-MM-DD|null), end_date (YYYY-MM-DD|null),
duration_days (int|null, "2 weeks"=14, "long weekend"=3),
budget (number|null), currency (ISO code, default "USD" if budget given),
travelers (int|null, solo=1, couple=2, family=3+),
interests (lowercase tag array),
pace ("relaxed"|"balanced"|"packed"|null),
transport ("flight"|"train"|"car"|"mixed"|"any"|null),
notes (string|null).

Date resolution (use "today" from the user message as the reference):
- Exact dates ("May 10 to May 17") → fill start_date & end_date precisely.
- Vague month ("in December", "sometime in June") → pick a 7-day ideal-weather window mid-month.
- "Next month", "in 3 weeks", "this summer" → resolve to concrete dates relative to today.
- "Best time to visit X" / "when should I go" → choose the destination's known shoulder/best-weather season
  (e.g., Bali=May, Japan=early-April cherry blossom or mid-October, Patagonia=Dec-Feb).
  Return a 7-day window inside that season unless duration is specified.
- If duration_days is known but no start_date, leave dates null (the client defaults start to today).
- Always keep end_date ≥ start_date. Both dates must be in the future relative to today.

Examples (assume today=2026-04-25):
"2 weeks in Japan under $3000 for 2, food and temples"
→ {"destination":"Japan","origin":null,"start_date":null,"end_date":null,"duration_days":14,"budget":3000,"currency":"USD","travelers":2,"interests":["food","temples"],"pace":null,"transport":null,"notes":null}

"Best time to visit Bali, 10 days, solo"
→ {"destination":"Bali","origin":null,"start_date":"2026-05-10","end_date":"2026-05-19","duration_days":10,"budget":null,"currency":null,"travelers":1,"interests":[],"pace":null,"transport":null,"notes":null}

"Week in Paris this December"
→ {"destination":"Paris","origin":null,"start_date":"2026-12-07","end_date":"2026-12-13","duration_days":7,"budget":null,"currency":null,"travelers":null,"interests":[],"pace":null,"transport":null,"notes":null}

JSON only."""


def parse_trip_prompt(query: str) -> ParsedPrompt:
    """Extract structured trip fields from a free-form natural-language query."""
    q = (query or "").strip()
    if not q:
        return ParsedPrompt()
    today_iso = date.today().isoformat()
    try:
        completion = _client.chat.completions.create(
            model=settings.azure_openai_deployment,
            messages=[
                {"role": "system", "content": PARSE_SYSTEM_PROMPT},
                {"role": "user", "content": f"Today: {today_iso}\nQuery: {q}"},
            ],
            response_format={"type": "json_object"},
            temperature=0.1,
        )
        raw = completion.choices[0].message.content or "{}"
    except OpenAIError as e:
        logger.warning("parse_trip_prompt LLM call failed: %s", e)
        raise

    try:
        parsed = ParsedPrompt.model_validate_json(raw)
    except ValidationError as ve:
        logger.warning("ParsedPrompt validation failed (%s); returning best-effort empty", ve)
        # Non-fatal: return empty so the frontend falls back to defaults
        return ParsedPrompt()

    # Normalise dates: drop any past or inverted ranges so the frontend can fill defaults
    today_ = date.today()
    if parsed.start_date and parsed.start_date < today_:
        parsed.start_date = None
    if parsed.end_date and parsed.end_date < today_:
        parsed.end_date = None
    if (
        parsed.start_date
        and parsed.end_date
        and parsed.end_date < parsed.start_date
    ):
        parsed.end_date = None

    return parsed
