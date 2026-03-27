from __future__ import annotations

from datetime import datetime
from typing import Optional
from pydantic import BaseModel, ConfigDict, Field


# ---------------------------------------------------------------------------
# Request schemas
# ---------------------------------------------------------------------------

class AppointmentCreate(BaseModel):
    patient_id: str
    appointment_type: str = Field(
        ...,
        pattern=r"^(glasses_delivery|hospital_referral|followup)$",
        description="Type of follow-up appointment",
    )
    scheduled_date: datetime = Field(..., description="ISO-8601 datetime for the appointment")
    location: Optional[str] = Field(default=None, max_length=500)
    notes: Optional[str] = None


class AppointmentUpdate(BaseModel):
    appointment_type: Optional[str] = Field(
        default=None,
        pattern=r"^(glasses_delivery|hospital_referral|followup)$",
    )
    scheduled_date: Optional[datetime] = None
    location: Optional[str] = Field(default=None, max_length=500)
    notes: Optional[str] = None
    status: Optional[str] = Field(
        default=None,
        pattern=r"^(scheduled|completed|cancelled)$",
    )


# ---------------------------------------------------------------------------
# Response schemas
# ---------------------------------------------------------------------------

class AppointmentResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: str
    patient_id: str
    appointment_type: str
    scheduled_date: datetime
    location: Optional[str]
    notes: Optional[str]
    status: str
    created_at: datetime


class AppointmentListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    items: list[AppointmentResponse]
    total: int
