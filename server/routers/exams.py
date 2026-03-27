from __future__ import annotations

from typing import Optional

from fastapi import APIRouter, Depends, HTTPException, status
from pydantic import BaseModel
from sqlalchemy.orm import Session

from db.database import get_db
from db.models import VisionExam, RefractionExam
from services import exam_service

router = APIRouter(tags=["exams"])


# ---------------------------------------------------------------------------
# Schemas
# ---------------------------------------------------------------------------

class VisionExamCreate(BaseModel):
    va_right: Optional[str] = None
    va_left: Optional[str] = None
    iop_right: Optional[float] = None
    iop_left: Optional[float] = None
    notes: Optional[str] = None
    staff_id: Optional[str] = None


class RefractionExamCreate(BaseModel):
    sph_right: Optional[float] = None
    cyl_right: Optional[float] = None
    axis_right: Optional[int] = None
    sph_left: Optional[float] = None
    cyl_left: Optional[float] = None
    axis_left: Optional[int] = None
    pd: Optional[float] = None
    add_right: Optional[float] = None
    add_left: Optional[float] = None
    notes: Optional[str] = None
    staff_id: Optional[str] = None


def _vision_out(exam: VisionExam) -> dict:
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


def _refraction_out(exam: RefractionExam) -> dict:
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
# Routes
# ---------------------------------------------------------------------------

@router.post(
    "/patients/{patient_id}/vision",
    status_code=status.HTTP_201_CREATED,
    summary="Create vision exam",
)
def create_vision_exam(
    patient_id: str,
    payload: VisionExamCreate,
    db: Session = Depends(get_db),
):
    exam = exam_service.create_vision_exam(db, patient_id, payload.model_dump())
    if not exam:
        raise HTTPException(status_code=404, detail="Patient not found")
    return _vision_out(exam)


@router.get("/patients/{patient_id}/vision", summary="Get latest vision exam")
def get_vision_exam(patient_id: str, db: Session = Depends(get_db)):
    exam = exam_service.get_vision_exam(db, patient_id)
    if not exam:
        raise HTTPException(status_code=404, detail="Vision exam not found")
    return _vision_out(exam)


@router.post(
    "/patients/{patient_id}/refraction",
    status_code=status.HTTP_201_CREATED,
    summary="Create refraction exam",
)
def create_refraction_exam(
    patient_id: str,
    payload: RefractionExamCreate,
    db: Session = Depends(get_db),
):
    exam = exam_service.create_refraction_exam(db, patient_id, payload.model_dump())
    if not exam:
        raise HTTPException(status_code=404, detail="Patient not found")
    return _refraction_out(exam)


@router.get("/patients/{patient_id}/refraction", summary="Get latest refraction exam")
def get_refraction_exam(patient_id: str, db: Session = Depends(get_db)):
    exam = exam_service.get_refraction_exam(db, patient_id)
    if not exam:
        raise HTTPException(status_code=404, detail="Refraction exam not found")
    return _refraction_out(exam)
