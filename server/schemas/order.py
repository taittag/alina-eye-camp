from __future__ import annotations

from datetime import datetime
from decimal import Decimal
from typing import Any, Optional
from pydantic import BaseModel, ConfigDict, Field, model_validator


# ---------------------------------------------------------------------------
# Order Item
# ---------------------------------------------------------------------------

class OrderItemCreate(BaseModel):
    product_id: str
    quantity: int = Field(..., ge=1)
    unit_price: Decimal = Field(..., ge=0)

    @property
    def computed_total(self) -> Decimal:
        return self.unit_price * self.quantity


class OrderItemResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: str
    order_id: str
    product_id: str
    quantity: int
    unit_price: Decimal
    total_price: Decimal


# ---------------------------------------------------------------------------
# Order
# ---------------------------------------------------------------------------

class OrderCreate(BaseModel):
    patient_id: str
    items: list[OrderItemCreate] = Field(..., min_length=1)
    payment_method: Optional[str] = Field(
        default=None,
        pattern=r"^(cash|ipos|transfer)$",
    )
    notes: Optional[str] = None

    @model_validator(mode="after")
    def validate_items_not_empty(self) -> "OrderCreate":
        if not self.items:
            raise ValueError("An order must contain at least one item.")
        return self


class OrderUpdate(BaseModel):
    payment_status: Optional[str] = Field(
        default=None,
        pattern=r"^(pending|paid|partial)$",
    )
    payment_method: Optional[str] = Field(
        default=None,
        pattern=r"^(cash|ipos|transfer)$",
    )
    paid_amount: Optional[Decimal] = Field(default=None, ge=0)
    ipos_transaction_id: Optional[str] = None
    ipos_payload: Optional[dict[str, Any]] = None
    notes: Optional[str] = None


class OrderResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: str
    patient_id: str
    total_amount: Decimal
    paid_amount: Decimal
    payment_status: str
    payment_method: Optional[str]
    ipos_transaction_id: Optional[str]
    ipos_payload: Optional[dict[str, Any]]
    notes: Optional[str]
    items: list[OrderItemResponse] = Field(default_factory=list)
    created_at: datetime
    updated_at: datetime


# ---------------------------------------------------------------------------
# IPOS Webhook
# ---------------------------------------------------------------------------

class IPOSWebhookPayload(BaseModel):
    """
    Payload received from the IPOS payment gateway webhook.

    The `raw` field captures the full original JSON for audit purposes.
    """
    transaction_id: str = Field(..., description="IPOS transaction reference ID")
    amount: Decimal = Field(..., ge=0, description="Transaction amount")
    status: str = Field(
        ...,
        pattern=r"^(success|failed|pending|reversed)$",
        description="Terminal payment status reported by IPOS",
    )
    currency: Optional[str] = Field(default="MYR", max_length=3)
    terminal_id: Optional[str] = None
    merchant_id: Optional[str] = None
    approval_code: Optional[str] = None
    card_type: Optional[str] = None
    raw: Optional[dict[str, Any]] = Field(
        default=None,
        description="Full raw payload from IPOS for audit logging",
    )
