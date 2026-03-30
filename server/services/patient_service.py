from __future__ import annotations

import json
from datetime import date, datetime
from typing import Optional

from sqlalchemy.orm import Session
from sqlalchemy import func

from db.models import Patient, Event, SyncQueue, SyncQueueStatusEnum, SyncOperationEnum, StationEnum, GenderEnum


# ---------------------------------------------------------------------------
# Gender normalization: accept 'male'/'female' (frontend) OR 'M'/'F' (DB)
# ---------------------------------------------------------------------------

_GENDER_MAP = {
    "male": GenderEnum.M,
    "female": GenderEnum.F,
    "m": GenderEnum.M,
    "f": GenderEnum.F,
    "other": GenderEnum.other,
}


def _normalize_gender(value: Optional[str]) -> Optional[GenderEnum]:
    if value is None:
        return None
    v = value.strip().lower()
    mapped = _GENDER_MAP.get(v)
    if mapped:
        return mapped
    # Try direct enum lookup (e.g. 'M', 'F' already)
    try:
        return GenderEnum(value.strip())
    except ValueError:
        return GenderEnum.other


# ---------------------------------------------------------------------------
# Pydantic-style input schema (plain dataclass to avoid pydantic dependency
# inside service layer – caller may pass dict or object with attributes)
# ---------------------------------------------------------------------------

class PatientCreate:
    def __init__(
        self,
        event_id: str,
        full_name: str,
        dob: Optional[date] = None,
        gender: Optional[str] = None,
        phone: Optional[str] = None,
        address: Optional[str] = None,
    ):
        self.event_id = event_id
        self.full_name = full_name
        self.dob = dob
        self.gender = _normalize_gender(gender)
        self.phone = phone
        self.address = address


# ---------------------------------------------------------------------------
# Helpers
# ---------------------------------------------------------------------------

def _add_to_sync_queue(
    db: Session,
    table_name: str,
    record_id: str,
    operation: SyncOperationEnum,
    payload: dict,
) -> None:
    entry = SyncQueue(
        table_name=table_name,
        record_id=record_id,
        operation=operation,
        payload=payload,
        status=SyncQueueStatusEnum.pending,
        retry_count=0,
    )
    db.add(entry)


def _patient_to_dict(patient: Patient) -> dict:
    return {
        "id": patient.id,
        "event_id": patient.event_id,
        "patient_code": patient.patient_code,
        "full_name": patient.full_name,
        "dob": str(patient.dob) if patient.dob else None,
        "gender": patient.gender.value if patient.gender else None,
        "phone": patient.phone,
        "address": patient.address,
        "current_station": patient.current_station.value if patient.current_station else None,
        "group_classification": patient.group_classification,
        "qr_code": patient.qr_code,
        "sync_status": patient.sync_status.value if patient.sync_status else None,
        "created_at": str(patient.created_at) if patient.created_at else None,
        "updated_at": str(patient.updated_at) if patient.updated_at else None,
    }


def _generate_patient_code(db: Session, event_id: str) -> str:
    """Generate sequential patient code like P001, P002, etc. scoped to event."""
    count = (
        db.query(func.count(Patient.id))
        .filter(Patient.event_id == event_id)
        .scalar()
    )
    return f"P{(count + 1):03d}"


# ---------------------------------------------------------------------------
# Service functions
# ---------------------------------------------------------------------------

def get_patient(db: Session, patient_id: str) -> Optional[Patient]:
    return db.query(Patient).filter(Patient.id == patient_id).first()


def get_patient_by_qr(db: Session, qr_code: str) -> Optional[Patient]:
    return db.query(Patient).filter(Patient.qr_code == qr_code).first()


def get_patients_by_event(
    db: Session,
    event_id: str,
    station: Optional[str] = None,
    limit: int = 50,
    offset: int = 0,
) -> list[Patient]:
    query = db.query(Patient).filter(Patient.event_id == event_id)
    if station:
        query = query.filter(Patient.current_station == station)
    return query.order_by(Patient.created_at.asc()).offset(offset).limit(limit).all()


def create_patient(db: Session, data: PatientCreate) -> Patient:
    from uuid import uuid4

    patient_id = str(uuid4())
    patient_code = _generate_patient_code(db, data.event_id)
    qr_code = f"eyecamp://{data.event_id}/{patient_id}"

    patient = Patient(
        id=patient_id,
        event_id=data.event_id,
        patient_code=patient_code,
        full_name=data.full_name,
        dob=data.dob,
        gender=data.gender,
        phone=data.phone,
        address=data.address,
        current_station=StationEnum.registration,
        qr_code=qr_code,
    )
    db.add(patient)
    db.flush()  # populate id / defaults before building payload

    _add_to_sync_queue(
        db,
        table_name="patients",
        record_id=patient_id,
        operation=SyncOperationEnum.insert,
        payload=_patient_to_dict(patient),
    )
    db.commit()
    db.refresh(patient)
    return patient


def update_patient_station(db: Session, patient_id: str, station: str) -> Optional[Patient]:
    patient = get_patient(db, patient_id)
    if not patient:
        return None
    patient.current_station = StationEnum(station)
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
    return patient


def bulk_import_patients(
    db: Session, event_id: str, rows: list[dict]
) -> dict:
    success_count = 0
    error_count = 0
    errors: list[dict] = []

    for idx, row in enumerate(rows):
        full_name = row.get("full_name", "").strip()
        if not full_name:
            error_count += 1
            errors.append({"row": idx + 1, "error": "full_name is required"})
            continue

        # Parse dob
        dob: Optional[date] = None
        raw_dob = row.get("dob")
        if raw_dob:
            try:
                if isinstance(raw_dob, (datetime,)):
                    dob = raw_dob.date()
                elif isinstance(raw_dob, date):
                    dob = raw_dob
                else:
                    dob = date.fromisoformat(str(raw_dob).strip())
            except (ValueError, TypeError):
                error_count += 1
                errors.append({"row": idx + 1, "error": f"Invalid dob format: {raw_dob}"})
                continue

        gender_raw = row.get("gender", "").strip().upper() if row.get("gender") else None
        if gender_raw and gender_raw not in ("M", "F", "OTHER"):
            gender_raw = "other"
        elif gender_raw == "OTHER":
            gender_raw = "other"

        data = PatientCreate(
            event_id=event_id,
            full_name=full_name,
            dob=dob,
            gender=gender_raw,
            phone=row.get("phone"),
            address=row.get("address"),
        )
        try:
            create_patient(db, data)
            success_count += 1
        except Exception as exc:
            db.rollback()
            error_count += 1
            errors.append({"row": idx + 1, "error": str(exc)})

    return {
        "success_count": success_count,
        "error_count": error_count,
        "errors": errors,
    }
