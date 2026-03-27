from __future__ import annotations

from typing import Optional
from datetime import date

from fastapi import APIRouter, Depends, HTTPException, UploadFile, File, Query, status
from fastapi.responses import StreamingResponse
from pydantic import BaseModel
from sqlalchemy.orm import Session
import io

from db.database import get_db
from db.models import Event, Patient, StationEnum
from services import patient_service
from services.patient_service import PatientCreate
from services.qr_service import generate_qr_png
from services.import_service import import_patients_from_excel

router = APIRouter(tags=["patients"])


# ---------------------------------------------------------------------------
# Schemas
# ---------------------------------------------------------------------------

class PatientCreateSchema(BaseModel):
    full_name: str
    dob: Optional[date] = None
    gender: Optional[str] = None
    phone: Optional[str] = None
    address: Optional[str] = None


class PatientUpdateSchema(BaseModel):
    full_name: Optional[str] = None
    dob: Optional[date] = None
    gender: Optional[str] = None
    phone: Optional[str] = None
    address: Optional[str] = None


class StationUpdateSchema(BaseModel):
    station: str


def _patient_out(p: Patient) -> dict:
    return {
        "id": p.id,
        "event_id": p.event_id,
        "patient_code": p.patient_code,
        "full_name": p.full_name,
        "dob": str(p.dob) if p.dob else None,
        "gender": p.gender.value if p.gender else None,
        "phone": p.phone,
        "address": p.address,
        "current_station": p.current_station.value if p.current_station else None,
        "group_classification": p.group_classification,
        "qr_code": p.qr_code,
        "sync_status": p.sync_status.value if p.sync_status else None,
        "created_at": str(p.created_at) if p.created_at else None,
        "updated_at": str(p.updated_at) if p.updated_at else None,
    }


# ---------------------------------------------------------------------------
# Routes
# ---------------------------------------------------------------------------

@router.get("/events/{event_id}/patients", summary="List patients in event")
def list_patients(
    event_id: str,
    station: Optional[str] = Query(None),
    limit: int = Query(50, ge=1, le=500),
    offset: int = Query(0, ge=0),
    db: Session = Depends(get_db),
):
    event = db.query(Event).filter(Event.id == event_id).first()
    if not event:
        raise HTTPException(status_code=404, detail="Event not found")

    patients = patient_service.get_patients_by_event(
        db, event_id, station=station, limit=limit, offset=offset
    )
    return [_patient_out(p) for p in patients]


@router.post(
    "/events/{event_id}/patients",
    status_code=status.HTTP_201_CREATED,
    summary="Register a walk-in patient",
)
def create_patient(
    event_id: str,
    payload: PatientCreateSchema,
    db: Session = Depends(get_db),
):
    event = db.query(Event).filter(Event.id == event_id).first()
    if not event:
        raise HTTPException(status_code=404, detail="Event not found")

    data = PatientCreate(
        event_id=event_id,
        full_name=payload.full_name,
        dob=payload.dob,
        gender=payload.gender,
        phone=payload.phone,
        address=payload.address,
    )
    patient = patient_service.create_patient(db, data)
    return _patient_out(patient)


@router.post(
    "/events/{event_id}/patients/import",
    summary="Bulk import patients from Excel",
)
async def import_patients(
    event_id: str,
    file: UploadFile = File(...),
    db: Session = Depends(get_db),
):
    event = db.query(Event).filter(Event.id == event_id).first()
    if not event:
        raise HTTPException(status_code=404, detail="Event not found")

    file_bytes = await file.read()
    result = import_patients_from_excel(db, event_id, file_bytes)
    return result


@router.get("/patients/qr/{qr_code}", summary="Look up patient by QR code")
def get_patient_by_qr(qr_code: str, db: Session = Depends(get_db)):
    patient = patient_service.get_patient_by_qr(db, qr_code)
    if not patient:
        raise HTTPException(status_code=404, detail="Patient not found")
    return _patient_out(patient)


@router.get("/patients/{patient_id}", summary="Get patient by ID")
def get_patient(patient_id: str, db: Session = Depends(get_db)):
    patient = patient_service.get_patient(db, patient_id)
    if not patient:
        raise HTTPException(status_code=404, detail="Patient not found")
    return _patient_out(patient)


@router.put("/patients/{patient_id}", summary="Update patient details")
def update_patient(
    patient_id: str,
    payload: PatientUpdateSchema,
    db: Session = Depends(get_db),
):
    patient = patient_service.get_patient(db, patient_id)
    if not patient:
        raise HTTPException(status_code=404, detail="Patient not found")

    from db.models import GenderEnum
    from services.patient_service import _add_to_sync_queue, _patient_to_dict, SyncOperationEnum

    if payload.full_name is not None:
        patient.full_name = payload.full_name
    if payload.dob is not None:
        patient.dob = payload.dob
    if payload.gender is not None:
        try:
            patient.gender = GenderEnum(payload.gender)
        except ValueError:
            raise HTTPException(status_code=400, detail=f"Invalid gender: {payload.gender}")
    if payload.phone is not None:
        patient.phone = payload.phone
    if payload.address is not None:
        patient.address = payload.address

    db.flush()
    _add_to_sync_queue(
        db,
        table_name="patients",
        record_id=patient_id,
        operation=SyncOperationEnum.update,
        payload=_patient_to_dict(patient),
    )
    db.commit()
    db.refresh(patient)
    return _patient_out(patient)


@router.put("/patients/{patient_id}/station", summary="Advance patient to a new station")
def update_station(
    patient_id: str,
    payload: StationUpdateSchema,
    db: Session = Depends(get_db),
):
    try:
        StationEnum(payload.station)
    except ValueError:
        raise HTTPException(status_code=400, detail=f"Invalid station: {payload.station}")

    patient = patient_service.update_patient_station(db, patient_id, payload.station)
    if not patient:
        raise HTTPException(status_code=404, detail="Patient not found")
    return _patient_out(patient)


@router.get("/qr/{patient_id}", summary="Get QR code PNG for patient")
def get_qr_image(patient_id: str, db: Session = Depends(get_db)):
    patient = patient_service.get_patient(db, patient_id)
    if not patient:
        raise HTTPException(status_code=404, detail="Patient not found")

    png_bytes = generate_qr_png(patient.qr_code)
    return StreamingResponse(
        io.BytesIO(png_bytes),
        media_type="image/png",
        headers={"Content-Disposition": f"inline; filename={patient.patient_code}_qr.png"},
    )
