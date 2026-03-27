from __future__ import annotations

from typing import Optional
from decimal import Decimal

from sqlalchemy.orm import Session

from db.models import (
    Order,
    Patient,
    PaymentStatusEnum,
    PaymentMethodEnum,
    SyncOperationEnum,
)
from services.patient_service import _add_to_sync_queue


# ---------------------------------------------------------------------------
# Serializer
# ---------------------------------------------------------------------------

def _order_to_dict(order: Order) -> dict:
    return {
        "id": order.id,
        "patient_id": order.patient_id,
        "total_amount": float(order.total_amount) if order.total_amount is not None else 0,
        "paid_amount": float(order.paid_amount) if order.paid_amount is not None else 0,
        "payment_status": order.payment_status.value if order.payment_status else None,
        "payment_method": order.payment_method.value if order.payment_method else None,
        "ipos_transaction_id": order.ipos_transaction_id,
        "ipos_payload": order.ipos_payload,
        "notes": order.notes,
        "created_at": str(order.created_at) if order.created_at else None,
        "updated_at": str(order.updated_at) if order.updated_at else None,
    }


# ---------------------------------------------------------------------------
# Service functions
# ---------------------------------------------------------------------------

def create_order(db: Session, patient_id: str, data: dict) -> Optional[Order]:
    from uuid import uuid4

    patient = db.query(Patient).filter(Patient.id == patient_id).first()
    if not patient:
        return None

    payment_method = None
    if data.get("payment_method"):
        try:
            payment_method = PaymentMethodEnum(data["payment_method"])
        except ValueError:
            payment_method = None

    order = Order(
        id=str(uuid4()),
        patient_id=patient_id,
        total_amount=Decimal(str(data.get("total_amount", 0))),
        paid_amount=Decimal(str(data.get("paid_amount", 0))),
        payment_status=PaymentStatusEnum.pending,
        payment_method=payment_method,
        notes=data.get("notes"),
    )
    db.add(order)
    db.flush()

    _add_to_sync_queue(
        db,
        table_name="orders",
        record_id=order.id,
        operation=SyncOperationEnum.insert,
        payload=_order_to_dict(order),
    )

    db.commit()
    db.refresh(order)
    return order


def process_ipos_webhook(db: Session, order_id: str, payload: dict) -> Optional[Order]:
    order = db.query(Order).filter(Order.id == order_id).first()
    if not order:
        return None

    # Update ipos fields
    order.ipos_transaction_id = payload.get("transaction_id") or payload.get("ipos_transaction_id") or order.ipos_transaction_id
    order.ipos_payload = payload

    # Determine payment_status from payload
    status_raw = payload.get("status", "").lower()
    if status_raw in ("success", "paid", "approved", "completed"):
        order.payment_status = PaymentStatusEnum.paid
        # Update paid_amount if provided
        if payload.get("amount"):
            try:
                order.paid_amount = Decimal(str(payload["amount"]))
            except Exception:
                pass
    elif status_raw in ("partial",):
        order.payment_status = PaymentStatusEnum.partial
        if payload.get("amount"):
            try:
                order.paid_amount = Decimal(str(payload["amount"]))
            except Exception:
                pass
    else:
        order.payment_status = PaymentStatusEnum.pending

    db.flush()
    _add_to_sync_queue(
        db,
        table_name="orders",
        record_id=order_id,
        operation=SyncOperationEnum.update,
        payload=_order_to_dict(order),
    )

    db.commit()
    db.refresh(order)
    return order


def get_order(db: Session, order_id: str) -> Optional[Order]:
    return db.query(Order).filter(Order.id == order_id).first()


def get_orders_by_patient(db: Session, patient_id: str) -> list[Order]:
    return (
        db.query(Order)
        .filter(Order.patient_id == patient_id)
        .order_by(Order.created_at.desc())
        .all()
    )
