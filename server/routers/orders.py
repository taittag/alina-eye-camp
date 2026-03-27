from __future__ import annotations

from typing import Optional

from fastapi import APIRouter, Depends, HTTPException, status
from pydantic import BaseModel
from sqlalchemy.orm import Session

from db.database import get_db
from db.models import Order
from services import order_service

router = APIRouter(tags=["orders"])


# ---------------------------------------------------------------------------
# Schemas
# ---------------------------------------------------------------------------

class OrderCreate(BaseModel):
    total_amount: float = 0.0
    paid_amount: float = 0.0
    payment_method: Optional[str] = None
    notes: Optional[str] = None


class IPOSWebhookPayload(BaseModel):
    transaction_id: Optional[str] = None
    ipos_transaction_id: Optional[str] = None
    status: Optional[str] = None
    amount: Optional[float] = None

    class Config:
        extra = "allow"


def _order_out(order: Order) -> dict:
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
# Routes
# ---------------------------------------------------------------------------

@router.post(
    "/patients/{patient_id}/orders",
    status_code=status.HTTP_201_CREATED,
    summary="Create an order for a patient",
)
def create_order(
    patient_id: str,
    payload: OrderCreate,
    db: Session = Depends(get_db),
):
    order = order_service.create_order(db, patient_id, payload.model_dump())
    if not order:
        raise HTTPException(status_code=404, detail="Patient not found")
    return _order_out(order)


@router.get("/patients/{patient_id}/orders", summary="Get orders for a patient")
def get_orders_by_patient(patient_id: str, db: Session = Depends(get_db)):
    orders = order_service.get_orders_by_patient(db, patient_id)
    return [_order_out(o) for o in orders]


@router.post(
    "/orders/{order_id}/ipos-webhook",
    summary="Receive iPOS payment webhook",
)
def ipos_webhook(
    order_id: str,
    payload: IPOSWebhookPayload,
    db: Session = Depends(get_db),
):
    order = order_service.process_ipos_webhook(
        db, order_id, payload.model_dump(exclude_unset=False)
    )
    if not order:
        raise HTTPException(status_code=404, detail="Order not found")
    return _order_out(order)
