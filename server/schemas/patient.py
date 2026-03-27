from __future__ import annotations

from datetime import date, datetime
from typing import Optional
from pydantic import BaseModel, ConfigDict, Field, field_validator


# ---------------------------------------------------------------------------
# Request schemas
# ---------------------------------------------------------------------------

class PatientCreate(BaseModel):
    event_id: str
    full_name: str = Field(..., min_length=1, max_length=255)
    dob: Optional[date] = None
    gender: Optional[str] = Field(default=None, pattern=r"^(M|F|other)$")
    phone: Optional[str] = Field(default=None, max_length=30)
    address: Optional[str] = None


class PatientUpdate(BaseModel):
    full_name: Optional[str] = Field(default=None, min_length=1, max_length=255)
    dob: Optional[date] = None
    gender: Optional[str] = Field(default=None, pattern=r"^(M|F|other)$")
    phone: Optional[str] = Field(default=None, max_length=30)
    address: Optional[str] = None
    group_classification: Optional[int] = Field(default=None, ge=1, le=3)


class PatientStationUpdate(BaseModel):
    """Advance a patient to a specific station."""
    station: str = Field(
        ...,
        pattern=r"^(registration|vision|refraction|consultation|payment|done)$",
    )


class PatientImportRow(BaseModel):
    """Schema used to validate a single row from an Excel import."""
    full_name: str = Field(..., min_length=1, max_length=255)
    dob: Optional[str] = None          # Accept as string; router converts to date
    gender: Optional[str] = Field(default=None, pattern=r"^(M|F|other)$")
    phone: Optional[str] = Field(default=None, max_length=30)
    address: Optional[str] = None

    @field_validator("gender", mode="before")
    @classmethod
    def normalise_gender(cls, v: Optional[str]) -> Optional[str]:
        if v is None:
            return v
        mapping = {"male": "M", "female": "F", "m": "M", "f": "F"}
        return mapping.get(v.strip().lower(), v.strip())


# ---------------------------------------------------------------------------
# Response schemas
# ---------------------------------------------------------------------------

class PatientResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: str
    event_id: str
    patient_code: str
    full_name: str
    dob: Optional[date]
    gender: Optional[str]
    phone: Optional[str]
    address: Optional[str]
    current_station: str
    group_classification: Optional[int]
    qr_code: str
    sync_status: str
    created_at: datetime
    updated_at: datetime


class PatientListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    items: list[PatientResponse]
    total: int
    page: int
    page_size: int
