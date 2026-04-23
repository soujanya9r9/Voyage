"""Natural-language → structured trip-request parser.

Takes the free-form text the user typed on the landing page and returns the
same fields the Plan form would collect, so the frontend can auto-fill the
itinerary request without making the user re-type.
"""

import logging

from fastapi import APIRouter, HTTPException, status
from openai import OpenAIError

from ..llm import parse_trip_prompt
from ..schemas import ParsedPrompt, ParsePromptRequest

logger = logging.getLogger(__name__)
router = APIRouter(prefix="/parse", tags=["parse"])


@router.post("", response_model=ParsedPrompt)
def parse(req: ParsePromptRequest) -> ParsedPrompt:
    try:
        return parse_trip_prompt(req.q)
    except OpenAIError as e:
        logger.exception("Azure OpenAI parse call failed")
        raise HTTPException(
            status_code=status.HTTP_502_BAD_GATEWAY,
            detail=f"Prompt parsing is unavailable right now: {e}",
        ) from e
