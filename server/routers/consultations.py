from __future__ import annotations

from typing import Optional
from datetime import date

from fastapi import APIRouter, Depends, HTTPException, status
from pydantic import BaseModel
from sqlalchemy.orm import Session

from db.database import get_db
from db.models import Consultation, Patient, SyncOperationEnum
from services.patient_service import _add_to_sync_queue

router = APIRouter(tags=["consultations"])


# ---------------------------------------------------------------------------
# Schemas
# ---------------------------------------------------------------------------

class ConsultationCreate(BaseModel):
    group_number: int
    recommendation: Optional[str] = None
    referral_hospital: Optional[str] = None
    referral_date: Optional[date] = None
    notes: Optional[str] = None
    staff_id: Optional[str] = None


def _consultation_out(c: Consultation) -> dict:
    return {
        "id": c.id,
        "patient_id": c.patient_id,
        "group_number": c.group_number,
        "recommendation": c.recommendation,
        "referral_hospital": c.referral_hospital,
        "referral_date": str(c.referral_date) if c.referral_date else None,
        "notes": c.notes,
        "staff_id": c.staff_id,
        "created_at": str(c.created_at) if c.created_at else None,
    }


# ---------------------------------------------------------------------------
# Routes
# ---------------------------------------------------------------------------

@router.post(
    "/patients/{patient_id}/consultation",
    status_code=status.HTTP_201_CREATED,
    summary="Create consultation record",
)
def create_consultation(
    patient_id: str,
    payload: ConsultationCreate,
    db: Session = Depends(get_db),
):
    from uuid import uuid4

    patient = db.query(Patient).filter(Patient.id == patient_id).first()
    if not patient:
        raise HTTPException(status_code=404, detail="Patient not found")

    if payload.group_number not in (1, 2, 3):
        raise HTTPException(status_code=400, detail="group_number must be 1, 2, or 3")

    consultation = Consultation(
        id=str(uuid4()),
        patient_id=patient_id,
        group_number=payload.group_number,
        recommendation=payload.recommendation,
        referral_hospital=payload.referral_hospital,
        referral_date=payload.referral_date,
        notes=payload.notes,
        staff_id=payload.staff_id,
    )
    db.add(consultation)
    db.flush()

    _add_to_sync_queue(
        db,
        table_name="consultations",
        record_id=consultation.id,
        operation=SyncOperationEnum.insert,
        payload=_consultation_out(consultation),
    )

    db.commit()
    db.refresh(consultation)
    return _consultation_out(consultation)


@router.get("/patients/{patient_id}/consultation", summary="Get latest consultation")
def get_consultation(patient_id: str, db: Session = Depends(get_db)):
    patient = db.query(Patient).filter(Patient.id == patient_id).first()
    if not patient:
        raise HTTPException(status_code=404, detail="Patient not found")

    consultation = (
        db.query(Consultation)
        .filter(Consultation.patient_id == patient_id)
        .order_by(Consultation.created_at.desc())
        .first()
    )
    if not consultation:
        raise HTTPException(status_code=404, detail="Consultation not found")
    return _consultation_out(consultation)
