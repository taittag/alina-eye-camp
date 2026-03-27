from __future__ import annotations

from datetime import date, datetime
from typing import Optional
from pydantic import BaseModel, ConfigDict, Field


# ---------------------------------------------------------------------------
# Request schemas
# ---------------------------------------------------------------------------

class ConsultationCreate(BaseModel):
    patient_id: str
    group_number: int = Field(..., ge=1, le=3,
                               description="Clinical group: 1=normal, 2=glasses needed, 3=referral")
    recommendation: Optional[str] = None
    referral_hospital: Optional[str] = Field(default=None, max_length=500)
    referral_date: Optional[date] = None
    notes: Optional[str] = None
    staff_id: Optional[str] = None


class ConsultationUpdate(BaseModel):
    group_number: Optional[int] = Field(default=None, ge=1, le=3)
    recommendation: Optional[str] = None
    referral_hospital: Optional[str] = Field(default=None, max_length=500)
    referral_date: Optional[date] = None
    notes: Optional[str] = None
    staff_id: Optional[str] = None


# ---------------------------------------------------------------------------
# Response schemas
# ---------------------------------------------------------------------------

class ConsultationResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: str
    patient_id: str
    group_number: int
    recommendation: Optional[str]
    referral_hospital: Optional[str]
    referral_date: Optional[date]
    notes: Optional[str]
    staff_id: Optional[str]
    created_at: datetime
