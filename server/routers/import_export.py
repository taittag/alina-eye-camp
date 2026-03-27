from __future__ import annotations

from fastapi import APIRouter, Depends, HTTPException, UploadFile, File
from fastapi.responses import StreamingResponse
from sqlalchemy.orm import Session
import io

from db.database import get_db
from db.models import Event
from services.import_service import import_patients_from_excel
from services.export_service import export_event_report

router = APIRouter(tags=["import_export"])


@router.post(
    "/import/patients/{event_id}",
    summary="Import patients from an Excel file",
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


@router.get(
    "/export/event/{event_id}",
    summary="Download Excel report for an event",
)
def export_event(event_id: str, db: Session = Depends(get_db)):
    event = db.query(Event).filter(Event.id == event_id).first()
    if not event:
        raise HTTPException(status_code=404, detail="Event not found")

    try:
        excel_bytes = export_event_report(db, event_id)
    except RuntimeError as exc:
        raise HTTPException(status_code=500, detail=str(exc))

    filename = f"event_{event_id}_report.xlsx"
    return StreamingResponse(
        io.BytesIO(excel_bytes),
        media_type="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        headers={"Content-Disposition": f"attachment; filename={filename}"},
    )
