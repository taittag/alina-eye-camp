from __future__ import annotations

import io
from datetime import date, datetime
from typing import Optional

from sqlalchemy.orm import Session

from services.patient_service import bulk_import_patients


# Expected column names (case-insensitive)
EXPECTED_COLUMNS = {"full_name", "dob", "gender", "phone", "address"}


def import_patients_from_excel(db: Session, event_id: str, file_bytes: bytes) -> dict:
    """
    Read an Excel file (bytes) and bulk-import patients for the given event.

    Expected columns: full_name, dob (YYYY-MM-DD), gender, phone, address.
    Returns a dict with success_count, error_count, errors.
    """
    try:
        import openpyxl
    except ImportError:
        return {
            "success_count": 0,
            "error_count": 1,
            "errors": [{"row": 0, "error": "openpyxl is not installed"}],
        }

    wb = openpyxl.load_workbook(io.BytesIO(file_bytes), read_only=True, data_only=True)
    ws = wb.active

    rows_iter = ws.iter_rows(values_only=True)

    # Read header row
    try:
        header_row = next(rows_iter)
    except StopIteration:
        return {"success_count": 0, "error_count": 0, "errors": []}

    # Normalise header names
    headers = [str(h).strip().lower() if h is not None else "" for h in header_row]

    # Map column name → index
    col_index: dict[str, int] = {}
    for idx, name in enumerate(headers):
        if name in EXPECTED_COLUMNS:
            col_index[name] = idx

    if "full_name" not in col_index:
        return {
            "success_count": 0,
            "error_count": 1,
            "errors": [
                {
                    "row": 1,
                    "error": "Header row missing required column 'full_name'",
                }
            ],
        }

    def _get(row: tuple, key: str):
        idx = col_index.get(key)
        if idx is None or idx >= len(row):
            return None
        val = row[idx]
        if val is None:
            return None
        return val

    rows: list[dict] = []
    for row in rows_iter:
        if all(cell is None for cell in row):
            continue  # skip empty rows

        raw_dob = _get(row, "dob")
        # openpyxl may return date/datetime objects from Excel date cells
        if isinstance(raw_dob, datetime):
            dob = raw_dob.date()
        elif isinstance(raw_dob, date):
            dob = raw_dob
        elif raw_dob is not None:
            try:
                dob = date.fromisoformat(str(raw_dob).strip())
            except ValueError:
                dob = str(raw_dob)  # pass raw; bulk_import will error it
        else:
            dob = None

        rows.append(
            {
                "full_name": _get(row, "full_name"),
                "dob": dob,
                "gender": _get(row, "gender"),
                "phone": _get(row, "phone"),
                "address": _get(row, "address"),
            }
        )

    return bulk_import_patients(db, event_id, rows)
