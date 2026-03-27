from __future__ import annotations

from datetime import datetime
from decimal import Decimal
from typing import Optional
from pydantic import BaseModel, ConfigDict, Field


# ---------------------------------------------------------------------------
# Vision Exam
# ---------------------------------------------------------------------------

class VisionExamCreate(BaseModel):
    patient_id: str
    va_right: Optional[str] = Field(default=None, max_length=20,
                                    description="Visual acuity right eye, e.g. '6/6', 'CF', 'HM'")
    va_left: Optional[str] = Field(default=None, max_length=20)
    iop_right: Optional[Decimal] = Field(default=None, ge=0, le=100,
                                         description="Intraocular pressure right eye (mmHg)")
    iop_left: Optional[Decimal] = Field(default=None, ge=0, le=100)
    notes: Optional[str] = None
    staff_id: Optional[str] = None


class VisionExamResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: str
    patient_id: str
    va_right: Optional[str]
    va_left: Optional[str]
    iop_right: Optional[Decimal]
    iop_left: Optional[Decimal]
    notes: Optional[str]
    staff_id: Optional[str]
    created_at: datetime


# ---------------------------------------------------------------------------
# Refraction Exam
# ---------------------------------------------------------------------------

class RefractionExamCreate(BaseModel):
    patient_id: str
    # Right eye
    sph_right: Optional[Decimal] = Field(default=None, ge=-30, le=30,
                                          description="Sphere right eye (diopters)")
    cyl_right: Optional[Decimal] = Field(default=None, ge=-10, le=10,
                                          description="Cylinder right eye (diopters)")
    axis_right: Optional[int] = Field(default=None, ge=0, le=180,
                                       description="Axis right eye (degrees)")
    # Left eye
    sph_left: Optional[Decimal] = Field(default=None, ge=-30, le=30)
    cyl_left: Optional[Decimal] = Field(default=None, ge=-10, le=10)
    axis_left: Optional[int] = Field(default=None, ge=0, le=180)
    # Binocular
    pd: Optional[Decimal] = Field(default=None, ge=40, le=80,
                                   description="Pupillary distance (mm)")
    add_right: Optional[Decimal] = Field(default=None, ge=0, le=4,
                                          description="Reading addition right eye")
    add_left: Optional[Decimal] = Field(default=None, ge=0, le=4)
    notes: Optional[str] = None
    staff_id: Optional[str] = None


class RefractionExamResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: str
    patient_id: str
    sph_right: Optional[Decimal]
    cyl_right: Optional[Decimal]
    axis_right: Optional[int]
    sph_left: Optional[Decimal]
    cyl_left: Optional[Decimal]
    axis_left: Optional[int]
    pd: Optional[Decimal]
    add_right: Optional[Decimal]
    add_left: Optional[Decimal]
    notes: Optional[str]
    staff_id: Optional[str]
    created_at: datetime
