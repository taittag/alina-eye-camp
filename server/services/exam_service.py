from __future__ import annotations

from typing import Optional, Any
from decimal import Decimal

from sqlalchemy.orm import Session

from db.models import (
    Patient,
    VisionExam,
    RefractionExam,
    SyncQueue,
    SyncQueueStatusEnum,
    SyncOperationEnum,
)
from services.patient_service import _add_to_sync_queue, _patient_to_dict


# ---------------------------------------------------------------------------
# Group classification helpers
# ---------------------------------------------------------------------------

_VA_FRACTION_MAP = {
    "6/6": 1.0,
    "6/9": 0.67,
    "6/12": 0.5,
    "6/18": 0.33,
    "6/24": 0.25,
    "6/36": 0.17,
    "6/60": 0.1,
    "CF": 0.05,
    "HM": 0.02,
    "PL": 0.01,
    "NPL": 0.0,
}


def _va_to_decimal(va_str: Optional[str]) -> Optional[float]:
    """Convert a VA string (e.g. '6/18') to a decimal acuity value."""
    if not va_str:
        return None
    va_str = va_str.strip().upper()
    if va_str in _VA_FRACTION_MAP:
        return _VA_FRACTION_MAP[va_str]
    # Try parsing numeric fraction
    if "/" in va_str:
        try:
            num, den = va_str.split("/")
            return float(num) / float(den)
        except (ValueError, ZeroDivisionError):
            pass
    try:
        return float(va_str)
    except ValueError:
        return None


def _classify_group(
    va_right: Optional[str],
    va_left: Optional[str],
    iop_right: Optional[Any],
    iop_left: Optional[Any],
) -> int:
    """
    Group logic:
      - if IOP > 21 or VA_worse < 0.3  → group 3
      - if VA_worse < 0.5              → group 2
      - else                           → group 1
    VA_worse = min of the two eyes (lower decimal = worse).
    """
    va_r = _va_to_decimal(va_right)
    va_l = _va_to_decimal(va_left)

    # Determine worse VA (minimum)
    va_values = [v for v in (va_r, va_l) if v is not None]
    va_worse = min(va_values) if va_values else None

    # IOP check
    def _iop_float(val: Any) -> Optional[float]:
        if val is None:
            return None
        try:
            return float(val)
        except (TypeError, ValueError):
            return None

    iop_r = _iop_float(iop_right)
    iop_l = _iop_float(iop_left)
    iop_values = [v for v in (iop_r, iop_l) if v is not None]
    iop_max = max(iop_values) if iop_values else None

    if (iop_max is not None and iop_max > 21) or (
        va_worse is not None and va_worse < 0.3
    ):
        return 3
    if va_worse is not None and va_worse < 0.5:
        return 2
    return 1


# ---------------------------------------------------------------------------
# Serializers
# ---------------------------------------------------------------------------

def _vision_exam_to_dict(exam: VisionExam) -> dict:
    return {
        "id": exam.id,
        "patient_id": exam.patient_id,
        "va_right": exam.va_right,
        "va_left": exam.va_left,
        "iop_right": float(exam.iop_right) if exam.iop_right is not None else None,
        "iop_left": float(exam.iop_left) if exam.iop_left is not None else None,
        "notes": exam.notes,
        "staff_id": exam.staff_id,
        "created_at": str(exam.created_at) if exam.created_at else None,
    }


def _refraction_exam_to_dict(exam: RefractionExam) -> dict:
    def _f(v):
        return float(v) if v is not None else None

    return {
        "id": exam.id,
        "patient_id": exam.patient_id,
        "sph_right": _f(exam.sph_right),
        "cyl_right": _f(exam.cyl_right),
        "axis_right": exam.axis_right,
        "sph_left": _f(exam.sph_left),
        "cyl_left": _f(exam.cyl_left),
        "axis_left": exam.axis_left,
        "pd": _f(exam.pd),
        "add_right": _f(exam.add_right),
        "add_left": _f(exam.add_left),
        "notes": exam.notes,
        "staff_id": exam.staff_id,
        "created_at": str(exam.created_at) if exam.created_at else None,
    }


# ---------------------------------------------------------------------------
# Service functions
# ---------------------------------------------------------------------------

def create_vision_exam(db: Session, patient_id: str, data: dict) -> Optional[VisionExam]:
    from uuid import uuid4

    patient: Optional[Patient] = db.query(Patient).filter(Patient.id == patient_id).first()
    if not patient:
        return None

    exam = VisionExam(
        id=str(uuid4()),
        patient_id=patient_id,
        va_right=data.get("va_right"),
        va_left=data.get("va_left"),
        iop_right=data.get("iop_right"),
        iop_left=data.get("iop_left"),
        notes=data.get("notes"),
        staff_id=data.get("staff_id"),
    )
    db.add(exam)
    db.flush()

    # Classify group and update patient
    group = _classify_group(
        exam.va_right, exam.va_left, exam.iop_right, exam.iop_left
    )
    patient.group_classification = group
    db.flush()

    # Sync queue entries
    _add_to_sync_queue(
        db,
        table_name="vision_exams",
        record_id=exam.id,
        operation=SyncOperationEnum.insert,
        payload=_vision_exam_to_dict(exam),
    )
    _add_to_sync_queue(
        db,
        table_name="patients",
        record_id=patient_id,
        operation=SyncOperationEnum.update,
        payload=_patient_to_dict(patient),
    )

    db.commit()
    db.refresh(exam)
    return exam


def create_refraction_exam(db: Session, patient_id: str, data: dict) -> Optional[RefractionExam]:
    from uuid import uuid4

    patient = db.query(Patient).filter(Patient.id == patient_id).first()
    if not patient:
        return None

    exam = RefractionExam(
        id=str(uuid4()),
        patient_id=patient_id,
        sph_right=data.get("sph_right"),
        cyl_right=data.get("cyl_right"),
        axis_right=data.get("axis_right"),
        sph_left=data.get("sph_left"),
        cyl_left=data.get("cyl_left"),
        axis_left=data.get("axis_left"),
        pd=data.get("pd"),
        add_right=data.get("add_right"),
        add_left=data.get("add_left"),
        notes=data.get("notes"),
        staff_id=data.get("staff_id"),
    )
    db.add(exam)
    db.flush()

    _add_to_sync_queue(
        db,
        table_name="refraction_exams",
        record_id=exam.id,
        operation=SyncOperationEnum.insert,
        payload=_refraction_exam_to_dict(exam),
    )

    db.commit()
    db.refresh(exam)
    return exam


def get_vision_exam(db: Session, patient_id: str) -> Optional[VisionExam]:
    return (
        db.query(VisionExam)
        .filter(VisionExam.patient_id == patient_id)
        .order_by(VisionExam.created_at.desc())
        .first()
    )


def get_refraction_exam(db: Session, patient_id: str) -> Optional[RefractionExam]:
    return (
        db.query(RefractionExam)
        .filter(RefractionExam.patient_id == patient_id)
        .order_by(RefractionExam.created_at.desc())
        .first()
    )
