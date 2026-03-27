from __future__ import annotations

from typing import Optional
from datetime import datetime

from fastapi import APIRouter, Depends, HTTPException, status
from pydantic import BaseModel
from sqlalchemy.orm import Session

from db.database import get_db
from db.models import Appointment, Patient, AppointmentTypeEnum, AppointmentStatusEnum, SyncOperationEnum
from services.patient_service import _add_to_sync_queue

router = APIRouter(tags=["appointments"])


# ---------------------------------------------------------------------------
# Schemas
# ---------------------------------------------------------------------------

class AppointmentCreate(BaseModel):
    appointment_type: str
    scheduled_date: datetime
    location: Optional[str] = None
    notes: Optional[str] = None


def _appointment_out(a: Appointment) -> dict:
    return {
        "id": a.id,
        "patient_id": a.patient_id,
        "appointment_type": a.appointment_type.value if a.appointment_type else None,
        "scheduled_date": str(a.scheduled_date) if a.scheduled_date else None,
        "location": a.location,
        "notes": a.notes,
        "status": a.status.value if a.status else None,
        "created_at": str(a.created_at) if a.created_at else None,
    }


# ---------------------------------------------------------------------------
# Routes
# ---------------------------------------------------------------------------

@router.post(
    "/patients/{patient_id}/appointments",
    status_code=status.HTTP_201_CREATED,
    summary="Create an appointment for a patient",
)
def create_appointment(
    patient_id: str,
    payload: AppointmentCreate,
    db: Session = Depends(get_db),
):
    from uuid import uuid4

    patient = db.query(Patient).filter(Patient.id == patient_id).first()
    if not patient:
        raise HTTPException(status_code=404, detail="Patient not found")

    try:
        appt_type = AppointmentTypeEnum(payload.appointment_type)
    except ValueError:
        raise HTTPException(
            status_code=400,
            detail=f"Invalid appointment_type: {payload.appointment_type}. "
                   f"Valid values: {[e.value for e in AppointmentTypeEnum]}",
        )

    appointment = Appointment(
        id=str(uuid4()),
        patient_id=patient_id,
        appointment_type=appt_type,
        scheduled_date=payload.scheduled_date,
        location=payload.location,
        notes=payload.notes,
        status=AppointmentStatusEnum.scheduled,
    )
    db.add(appointment)
    db.flush()

    _add_to_sync_queue(
        db,
        table_name="appointments",
        record_id=appointment.id,
        operation=SyncOperationEnum.insert,
        payload=_appointment_out(appointment),
    )

    db.commit()
    db.refresh(appointment)
    return _appointment_out(appointment)


@router.get("/patients/{patient_id}/appointments", summary="List appointments for a patient")
def list_appointments(patient_id: str, db: Session = Depends(get_db)):
    patient = db.query(Patient).filter(Patient.id == patient_id).first()
    if not patient:
        raise HTTPException(status_code=404, detail="Patient not found")

    appointments = (
        db.query(Appointment)
        .filter(Appointment.patient_id == patient_id)
        .order_by(Appointment.scheduled_date.asc())
        .all()
    )
    return [_appointment_out(a) for a in appointments]
