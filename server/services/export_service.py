from __future__ import annotations

import io
from typing import Optional

from sqlalchemy.orm import Session

from db.models import Patient, VisionExam, RefractionExam, Consultation, Order, Event


def _col_width(ws, col_letter: str, width: float) -> None:
    ws.column_dimensions[col_letter].width = width


def _auto_width(ws) -> None:
    """Set column widths based on max content length."""
    for col in ws.columns:
        max_len = 0
        col_letter = col[0].column_letter
        for cell in col:
            try:
                length = len(str(cell.value)) if cell.value is not None else 0
                max_len = max(max_len, length)
            except Exception:
                pass
        ws.column_dimensions[col_letter].width = min(max(max_len + 2, 10), 60)


def export_event_report(db: Session, event_id: str) -> bytes:
    """
    Build an Excel report for the event and return raw bytes.

    Sheet 1: Patient list with all exam results.
    Sheet 2: Stats summary.
    """
    try:
        import openpyxl
        from openpyxl.styles import Font, PatternFill, Alignment
        from openpyxl.utils import get_column_letter
    except ImportError:
        raise RuntimeError("openpyxl is not installed")

    event: Optional[Event] = db.query(Event).filter(Event.id == event_id).first()
    patients: list[Patient] = (
        db.query(Patient).filter(Patient.event_id == event_id).order_by(Patient.created_at.asc()).all()
    )

    wb = openpyxl.Workbook()

    # -------------------------------------------------------------------------
    # Sheet 1: Patient List + Exam Results
    # -------------------------------------------------------------------------
    ws1 = wb.active
    ws1.title = "Patients"

    header_font = Font(bold=True, color="FFFFFF")
    header_fill = PatternFill(start_color="2E4057", end_color="2E4057", fill_type="solid")
    center = Alignment(horizontal="center", vertical="center")

    headers = [
        "No.",
        "Patient Code",
        "Full Name",
        "DOB",
        "Gender",
        "Phone",
        "Address",
        "Station",
        "Group",
        # Vision
        "VA Right",
        "VA Left",
        "IOP Right",
        "IOP Left",
        "Vision Notes",
        # Refraction
        "SPH R",
        "CYL R",
        "AXIS R",
        "SPH L",
        "CYL L",
        "AXIS L",
        "PD",
        "Add R",
        "Add L",
        "Refraction Notes",
        # Consultation
        "Recommendation",
        "Referral Hospital",
        "Referral Date",
        # Order
        "Total Amount",
        "Paid Amount",
        "Payment Status",
        "Payment Method",
        "Created At",
    ]

    ws1.append(headers)
    for col_idx, _ in enumerate(headers, start=1):
        cell = ws1.cell(row=1, column=col_idx)
        cell.font = header_font
        cell.fill = header_fill
        cell.alignment = center

    # Pre-load related data into dicts keyed by patient_id
    vision_map: dict[str, VisionExam] = {}
    for v in db.query(VisionExam).filter(
        VisionExam.patient_id.in_([p.id for p in patients])
    ).all():
        if v.patient_id not in vision_map:
            vision_map[v.patient_id] = v

    refraction_map: dict[str, RefractionExam] = {}
    for r in db.query(RefractionExam).filter(
        RefractionExam.patient_id.in_([p.id for p in patients])
    ).all():
        if r.patient_id not in refraction_map:
            refraction_map[r.patient_id] = r

    consultation_map: dict[str, Consultation] = {}
    for c in db.query(Consultation).filter(
        Consultation.patient_id.in_([p.id for p in patients])
    ).all():
        if c.patient_id not in consultation_map:
            consultation_map[c.patient_id] = c

    order_map: dict[str, Order] = {}
    for o in db.query(Order).filter(
        Order.patient_id.in_([p.id for p in patients])
    ).all():
        if o.patient_id not in order_map:
            order_map[o.patient_id] = o

    def _f(val):
        return float(val) if val is not None else ""

    for idx, patient in enumerate(patients, start=1):
        v = vision_map.get(patient.id)
        r = refraction_map.get(patient.id)
        c = consultation_map.get(patient.id)
        o = order_map.get(patient.id)

        row = [
            idx,
            patient.patient_code,
            patient.full_name,
            str(patient.dob) if patient.dob else "",
            patient.gender.value if patient.gender else "",
            patient.phone or "",
            patient.address or "",
            patient.current_station.value if patient.current_station else "",
            patient.group_classification or "",
            # Vision
            v.va_right if v else "",
            v.va_left if v else "",
            _f(v.iop_right) if v else "",
            _f(v.iop_left) if v else "",
            v.notes or "" if v else "",
            # Refraction
            _f(r.sph_right) if r else "",
            _f(r.cyl_right) if r else "",
            r.axis_right or "" if r else "",
            _f(r.sph_left) if r else "",
            _f(r.cyl_left) if r else "",
            r.axis_left or "" if r else "",
            _f(r.pd) if r else "",
            _f(r.add_right) if r else "",
            _f(r.add_left) if r else "",
            r.notes or "" if r else "",
            # Consultation
            c.recommendation or "" if c else "",
            c.referral_hospital or "" if c else "",
            str(c.referral_date) if c and c.referral_date else "",
            # Order
            _f(o.total_amount) if o else "",
            _f(o.paid_amount) if o else "",
            o.payment_status.value if o and o.payment_status else "",
            o.payment_method.value if o and o.payment_method else "",
            str(patient.created_at)[:19] if patient.created_at else "",
        ]
        ws1.append(row)

    _auto_width(ws1)
    ws1.freeze_panes = "A2"

    # -------------------------------------------------------------------------
    # Sheet 2: Stats Summary
    # -------------------------------------------------------------------------
    ws2 = wb.create_sheet(title="Stats Summary")

    summary_header_fill = PatternFill(start_color="1A6B3C", end_color="1A6B3C", fill_type="solid")

    def _sh(row_data: list, bold: bool = False, fill=None):
        ws2.append(row_data)
        if bold or fill:
            for col_idx, _ in enumerate(row_data, start=1):
                cell = ws2.cell(row=ws2.max_row, column=col_idx)
                if bold:
                    cell.font = Font(bold=True, color="FFFFFF" if fill else "000000")
                if fill:
                    cell.fill = fill

    event_name = event.name if event else event_id
    event_date = str(event.camp_date) if event and event.camp_date else ""
    event_location = event.location if event else ""

    ws2.append(["Event Report"])
    ws2["A1"].font = Font(bold=True, size=14)
    ws2.append(["Event", event_name])
    ws2.append(["Date", event_date])
    ws2.append(["Location", event_location])
    ws2.append([])

    # Patients by station
    _sh(["Station", "Count"], bold=True, fill=summary_header_fill)
    from collections import Counter
    station_counter: Counter = Counter()
    group_counter: Counter = Counter()
    for p in patients:
        station_counter[p.current_station.value if p.current_station else "unknown"] += 1
        if p.group_classification:
            group_counter[p.group_classification] += 1

    for station, count in sorted(station_counter.items()):
        ws2.append([station, count])

    ws2.append([])
    _sh(["Group", "Count"], bold=True, fill=summary_header_fill)
    for group in sorted(group_counter.keys()):
        ws2.append([f"Group {group}", group_counter[group]])

    ws2.append([])
    _sh(["Metric", "Value"], bold=True, fill=summary_header_fill)
    ws2.append(["Total Patients", len(patients)])
    total_revenue = sum(
        float(o.paid_amount) for o in order_map.values() if o.paid_amount
    )
    ws2.append(["Total Revenue (paid)", round(total_revenue, 2)])
    vision_done = len(vision_map)
    refraction_done = len(refraction_map)
    ws2.append(["Vision Exams", vision_done])
    ws2.append(["Refraction Exams", refraction_done])

    _auto_width(ws2)

    # -------------------------------------------------------------------------
    # Serialize to bytes
    # -------------------------------------------------------------------------
    buf = io.BytesIO()
    wb.save(buf)
    return buf.getvalue()
