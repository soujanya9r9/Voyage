from datetime import date, datetime
from typing import Literal

from pydantic import BaseModel, Field, field_validator


Transport = Literal["flight", "train", "car", "mixed", "any"]
Pace = Literal["relaxed", "balanced", "packed"]
Tier = Literal["budget", "balanced", "luxury"]

TravelMode = Literal["flight", "train", "bus", "car", "ferry", "rideshare", "other"]
TravelLabel = Literal["cheapest", "fastest", "premium"]
AccomType = Literal["hostel", "guesthouse", "hotel", "apartment", "resort", "villa", "other"]
AccomLabel = Literal["cheapest", "comfort", "luxury"]


class TripRequest(BaseModel):
    destination: str = Field(min_length=1, max_length=200)
    origin: str | None = Field(default=None, max_length=200)
    start_date: date
    end_date: date
    budget: float = Field(gt=0)
    currency: str = Field(default="USD", min_length=1, max_length=8)
    travelers: int = Field(default=1, ge=1, le=20)
    transport: Transport = "any"
    interests: list[str] = Field(default_factory=list)
    pace: Pace = "balanced"
    notes: str | None = None

    @field_validator("end_date")
    @classmethod
    def end_after_start(cls, v: date, info):
        start = info.data.get("start_date")
        if start and v < start:
            raise ValueError("end_date must be on or after start_date")
        return v


class Activity(BaseModel):
    title: str
    description: str
    estimated_cost: float = 0.0
    duration_minutes: int = 60


class DayPlan(BaseModel):
    day: int
    date: date
    morning: list[Activity] = Field(default_factory=list)
    afternoon: list[Activity] = Field(default_factory=list)
    evening: list[Activity] = Field(default_factory=list)
    accommodation: str | None = None
    transport_notes: str | None = None


class PlanOption(BaseModel):
    tier: Tier
    summary: str
    total_estimated_cost: float
    days: list[DayPlan]
    highlights: list[str] = Field(default_factory=list)


class TravelOption(BaseModel):
    """One transport option between origin and destination."""

    label: TravelLabel
    mode: TravelMode
    provider: str
    estimated_price: float  # per person, round-trip where applicable
    duration_minutes: int  # one-way door-to-door
    notes: str | None = None


class AccommodationOption(BaseModel):
    """One lodging option at the destination."""

    label: AccomLabel
    name: str
    type: AccomType
    estimated_price_per_night: float
    total_estimated_price: float
    rating: float | None = Field(default=None, ge=0, le=5)
    neighborhood: str | None = None
    notes: str | None = None


class ItineraryResponse(BaseModel):
    destination: str
    origin: str | None = None
    start_date: date
    end_date: date
    currency: str = "USD"
    plans: list[PlanOption]
    travel_options: list[TravelOption] = Field(default_factory=list)
    accommodation_options: list[AccommodationOption] = Field(default_factory=list)


class CreateItineraryResult(BaseModel):
    id: str
    itinerary: ItineraryResponse


class SavedTripSummary(BaseModel):
    id: str
    destination: str
    start_date: date
    end_date: date
    created_at: datetime


class SavedTripDetail(SavedTripSummary):
    request: TripRequest
    itinerary: ItineraryResponse


class GeocodeResult(BaseModel):
    name: str
    display_name: str
    lat: float
    lon: float
    country: str | None = None
    type: str | None = None


class ParsedPrompt(BaseModel):
    """Structured fields extracted from a free-form natural-language trip brief.

    Every field is optional — the LLM returns null when the prompt doesn't
    mention it, and the frontend fills in defaults.
    """

    destination: str | None = None
    origin: str | None = None
    # Concrete dates, resolved by the LLM from vague phrases ("in December",
    # "next month", "best time to visit"). When both are present the frontend
    # uses them verbatim; when only one is present duration_days fills the gap.
    start_date: date | None = None
    end_date: date | None = None
    duration_days: int | None = Field(default=None, ge=1, le=60)
    budget: float | None = Field(default=None, ge=0)
    currency: str | None = Field(default=None, max_length=8)
    travelers: int | None = Field(default=None, ge=1, le=20)
    interests: list[str] = Field(default_factory=list)
    pace: Pace | None = None
    transport: Transport | None = None
    notes: str | None = None


class ParsePromptRequest(BaseModel):
    q: str = Field(min_length=1, max_length=500)
