import logging
import uuid

from fastapi import APIRouter, Depends, HTTPException, status
from openai import OpenAIError
from pydantic import ValidationError
from sqlalchemy import select
from sqlalchemy.orm import Session

from ..db import get_db
from ..llm import generate_itinerary
from ..models import Trip
from ..schemas import (
    CreateItineraryResult,
    ItineraryResponse,
    SavedTripDetail,
    SavedTripSummary,
    TripRequest,
)

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/itineraries", tags=["itineraries"])


@router.post("", response_model=CreateItineraryResult, status_code=status.HTTP_201_CREATED)
def create_itinerary(req: TripRequest, db: Session = Depends(get_db)) -> CreateItineraryResult:
    try:
        itinerary = generate_itinerary(req)
    except OpenAIError as e:
        logger.exception("Azure OpenAI call failed")
        raise HTTPException(
            status_code=status.HTTP_502_BAD_GATEWAY,
            detail=f"Azure OpenAI error: {e}",
        ) from e
    except ValidationError as e:
        logger.exception("LLM returned unparseable itinerary")
        raise HTTPException(
            status_code=status.HTTP_502_BAD_GATEWAY,
            detail="The AI returned an invalid itinerary. Please try again.",
        ) from e

    trip = Trip(
        id=str(uuid.uuid4()),
        user_id="local",
        destination=req.destination,
        start_date=req.start_date,
        end_date=req.end_date,
        request_json=req.model_dump_json(),
        response_json=itinerary.model_dump_json(),
    )
    db.add(trip)
    db.commit()
    db.refresh(trip)

    return CreateItineraryResult(id=trip.id, itinerary=itinerary)


@router.get("", response_model=list[SavedTripSummary])
def list_trips(db: Session = Depends(get_db)) -> list[SavedTripSummary]:
    rows = db.execute(select(Trip).order_by(Trip.created_at.desc())).scalars().all()
    return [
        SavedTripSummary(
            id=t.id,
            destination=t.destination,
            start_date=t.start_date,
            end_date=t.end_date,
            created_at=t.created_at,
        )
        for t in rows
    ]


@router.get("/{trip_id}", response_model=SavedTripDetail)
def get_trip(trip_id: str, db: Session = Depends(get_db)) -> SavedTripDetail:
    trip = db.get(Trip, trip_id)
    if trip is None:
        raise HTTPException(status_code=404, detail="Trip not found")
    return SavedTripDetail(
        id=trip.id,
        destination=trip.destination,
        start_date=trip.start_date,
        end_date=trip.end_date,
        created_at=trip.created_at,
        request=TripRequest.model_validate_json(trip.request_json),
        itinerary=ItineraryResponse.model_validate_json(trip.response_json),
    )


@router.delete("/{trip_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_trip(trip_id: str, db: Session = Depends(get_db)) -> None:
    trip = db.get(Trip, trip_id)
    if trip is None:
        raise HTTPException(status_code=404, detail="Trip not found")
    db.delete(trip)
    db.commit()
