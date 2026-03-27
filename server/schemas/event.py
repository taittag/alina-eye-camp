from __future__ import annotations

from datetime import date, datetime
from typing import Optional
from pydantic import BaseModel, ConfigDict, Field


# ---------------------------------------------------------------------------
# Request schemas
# ---------------------------------------------------------------------------

class EventCreate(BaseModel):
    name: str = Field(..., min_length=1, max_length=255)
    location: str = Field(..., min_length=1, max_length=500)
    camp_date: date
    description: Optional[str] = None
    status: Optional[str] = Field(default="draft")


class EventUpdate(BaseModel):
    name: Optional[str] = Field(default=None, min_length=1, max_length=255)
    location: Optional[str] = Field(default=None, min_length=1, max_length=500)
    camp_date: Optional[date] = None
    description: Optional[str] = None
    status: Optional[str] = None


# ---------------------------------------------------------------------------
# Response schemas
# ---------------------------------------------------------------------------

class EventStats(BaseModel):
    """Aggregated statistics for a single event."""
    model_config = ConfigDict(from_attributes=True)

    total_patients: int = 0
    by_station: dict[str, int] = Field(default_factory=dict)
    by_group: dict[str, int] = Field(default_factory=dict)
    completed: int = 0


class EventResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: str
    name: str
    location: str
    camp_date: date
    description: Optional[str]
    status: str
    created_at: datetime
    updated_at: datetime

    # Computed / injected by the router
    total_patients: int = 0
    completed_patients: int = 0


class EventListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    items: list[EventResponse]
    total: int
