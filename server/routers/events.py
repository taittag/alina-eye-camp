from __future__ import annotations

from typing import Optional
from datetime import date

from fastapi import APIRouter, Depends, HTTPException, status
from pydantic import BaseModel
from sqlalchemy.orm import Session
from sqlalchemy import func

from db.database import get_db
from db.models import Event, Patient, EventStatusEnum, StationEnum

router = APIRouter(prefix="/events", tags=["events"])


# ---------------------------------------------------------------------------
# Schemas
# ---------------------------------------------------------------------------

class EventCreate(BaseModel):
    name: str
    location: str
    camp_date: date
    description: Optional[str] = None
    status: Optional[str] = EventStatusEnum.draft.value


class EventUpdate(BaseModel):
    name: Optional[str] = None
    location: Optional[str] = None
    camp_date: Optional[date] = None
    description: Optional[str] = None
    status: Optional[str] = None


def _event_out(event: Event) -> dict:
    return {
        "id": event.id,
        "name": event.name,
        "location": event.location,
        "camp_date": str(event.camp_date),
        "description": event.description,
        "status": event.status.value if event.status else None,
        "created_at": str(event.created_at) if event.created_at else None,
        "updated_at": str(event.updated_at) if event.updated_at else None,
    }


# ---------------------------------------------------------------------------
# Routes
# ---------------------------------------------------------------------------

@router.get("", summary="List all events")
def list_events(db: Session = Depends(get_db)):
    events = db.query(Event).order_by(Event.camp_date.desc()).all()
    return [_event_out(e) for e in events]


@router.post("", status_code=status.HTTP_201_CREATED, summary="Create an event")
def create_event(payload: EventCreate, db: Session = Depends(get_db)):
    from uuid import uuid4

    try:
        event_status = EventStatusEnum(payload.status) if payload.status else EventStatusEnum.draft
    except ValueError:
        raise HTTPException(status_code=400, detail=f"Invalid status: {payload.status}")

    event = Event(
        id=str(uuid4()),
        name=payload.name,
        location=payload.location,
        camp_date=payload.camp_date,
        description=payload.description,
        status=event_status,
    )
    db.add(event)
    db.commit()
    db.refresh(event)
    return _event_out(event)


@router.get("/{event_id}", summary="Get an event by ID")
def get_event(event_id: str, db: Session = Depends(get_db)):
    event = db.query(Event).filter(Event.id == event_id).first()
    if not event:
        raise HTTPException(status_code=404, detail="Event not found")
    return _event_out(event)


@router.put("/{event_id}", summary="Update an event")
def update_event(event_id: str, payload: EventUpdate, db: Session = Depends(get_db)):
    event = db.query(Event).filter(Event.id == event_id).first()
    if not event:
        raise HTTPException(status_code=404, detail="Event not found")

    if payload.name is not None:
        event.name = payload.name
    if payload.location is not None:
        event.location = payload.location
    if payload.camp_date is not None:
        event.camp_date = payload.camp_date
    if payload.description is not None:
        event.description = payload.description
    if payload.status is not None:
        try:
            event.status = EventStatusEnum(payload.status)
        except ValueError:
            raise HTTPException(status_code=400, detail=f"Invalid status: {payload.status}")

    db.commit()
    db.refresh(event)
    return _event_out(event)


@router.get("/{event_id}/stats", summary="Get event statistics")
def event_stats(event_id: str, db: Session = Depends(get_db)):
    event = db.query(Event).filter(Event.id == event_id).first()
    if not event:
        raise HTTPException(status_code=404, detail="Event not found")

    patients = db.query(Patient).filter(Patient.event_id == event_id).all()

    # By station
    station_counts: dict[str, int] = {}
    for s in StationEnum:
        station_counts[s.value] = 0
    for p in patients:
        key = p.current_station.value if p.current_station else "registration"
        station_counts[key] = station_counts.get(key, 0) + 1

    # By group
    group_counts: dict[str, int] = {"1": 0, "2": 0, "3": 0, "unclassified": 0}
    for p in patients:
        if p.group_classification in (1, 2, 3):
            group_counts[str(p.group_classification)] += 1
        else:
            group_counts["unclassified"] += 1

    return {
        "event_id": event_id,
        "total_patients": len(patients),
        "by_station": station_counts,
        "by_group": group_counts,
    }
