from uuid import uuid4
from datetime import datetime, timezone
from sqlalchemy import (
    Column, String, Integer, DateTime, Date, Text, Numeric,
    ForeignKey, Enum as SAEnum, JSON, Boolean
)
from sqlalchemy.orm import relationship
from db.database import Base
import enum


# ---------------------------------------------------------------------------
# Enums
# ---------------------------------------------------------------------------

class StationEnum(str, enum.Enum):
    registration = "registration"
    vision = "vision"
    refraction = "refraction"
    consultation = "consultation"
    payment = "payment"
    done = "done"


class SyncStatusEnum(str, enum.Enum):
    pending = "pending"
    synced = "synced"


class PaymentStatusEnum(str, enum.Enum):
    pending = "pending"
    paid = "paid"
    partial = "partial"


class PaymentMethodEnum(str, enum.Enum):
    cash = "cash"
    ipos = "ipos"
    transfer = "transfer"


class AppointmentTypeEnum(str, enum.Enum):
    glasses_delivery = "glasses_delivery"
    hospital_referral = "hospital_referral"
    followup = "followup"


class AppointmentStatusEnum(str, enum.Enum):
    scheduled = "scheduled"
    completed = "completed"
    cancelled = "cancelled"


class SyncOperationEnum(str, enum.Enum):
    insert = "insert"
    update = "update"
    delete = "delete"


class SyncQueueStatusEnum(str, enum.Enum):
    pending = "pending"
    processing = "processing"
    done = "done"
    failed = "failed"


class GenderEnum(str, enum.Enum):
    M = "M"
    F = "F"
    other = "other"


class EventStatusEnum(str, enum.Enum):
    draft = "draft"
    active = "active"
    completed = "completed"
    archived = "archived"


# ---------------------------------------------------------------------------
# Helper
# ---------------------------------------------------------------------------

def _uuid() -> str:
    return str(uuid4())


def _now() -> datetime:
    return datetime.now(timezone.utc)


# ---------------------------------------------------------------------------
# Models
# ---------------------------------------------------------------------------

class Event(Base):
    __tablename__ = "events"

    id = Column(String(36), primary_key=True, default=_uuid)
    name = Column(String(255), nullable=False)
    location = Column(String(500), nullable=False)
    camp_date = Column(Date, nullable=False)
    description = Column(Text, nullable=True)
    status = Column(
        SAEnum(EventStatusEnum, name="event_status_enum", native_enum=False),
        nullable=False,
        default=EventStatusEnum.draft,
    )
    created_at = Column(DateTime(timezone=True), nullable=False, default=_now)
    updated_at = Column(DateTime(timezone=True), nullable=False, default=_now, onupdate=_now)

    # Relationships
    patients = relationship("Patient", back_populates="event", cascade="all, delete-orphan")


class Patient(Base):
    __tablename__ = "patients"

    id = Column(String(36), primary_key=True, default=_uuid)
    event_id = Column(String(36), ForeignKey("events.id", ondelete="CASCADE"), nullable=False, index=True)
    patient_code = Column(String(20), nullable=False, unique=True)
    full_name = Column(String(255), nullable=False)
    dob = Column(Date, nullable=True)
    gender = Column(
        SAEnum(GenderEnum, name="gender_enum", native_enum=False),
        nullable=True,
    )
    phone = Column(String(30), nullable=True)
    address = Column(Text, nullable=True)
    current_station = Column(
        SAEnum(StationEnum, name="station_enum", native_enum=False),
        nullable=False,
        default=StationEnum.registration,
    )
    group_classification = Column(Integer, nullable=True)  # 1, 2, or 3
    qr_code = Column(String(255), nullable=False, unique=True)
    sync_status = Column(
        SAEnum(SyncStatusEnum, name="sync_status_enum", native_enum=False),
        nullable=False,
        default=SyncStatusEnum.pending,
    )
    created_at = Column(DateTime(timezone=True), nullable=False, default=_now)
    updated_at = Column(DateTime(timezone=True), nullable=False, default=_now, onupdate=_now)

    # Relationships
    event = relationship("Event", back_populates="patients")
    vision_exams = relationship("VisionExam", back_populates="patient", cascade="all, delete-orphan")
    refraction_exams = relationship("RefractionExam", back_populates="patient", cascade="all, delete-orphan")
    consultations = relationship("Consultation", back_populates="patient", cascade="all, delete-orphan")
    orders = relationship("Order", back_populates="patient", cascade="all, delete-orphan")
    appointments = relationship("Appointment", back_populates="patient", cascade="all, delete-orphan")


class VisionExam(Base):
    __tablename__ = "vision_exams"

    id = Column(String(36), primary_key=True, default=_uuid)
    patient_id = Column(String(36), ForeignKey("patients.id", ondelete="CASCADE"), nullable=False, index=True)
    va_right = Column(String(20), nullable=True)   # e.g. "6/6", "6/18", "CF", "HM"
    va_left = Column(String(20), nullable=True)
    iop_right = Column(Numeric(6, 2), nullable=True)  # intraocular pressure mmHg
    iop_left = Column(Numeric(6, 2), nullable=True)
    notes = Column(Text, nullable=True)
    staff_id = Column(String(36), ForeignKey("staff.id", ondelete="SET NULL"), nullable=True)
    created_at = Column(DateTime(timezone=True), nullable=False, default=_now)

    # Relationships
    patient = relationship("Patient", back_populates="vision_exams")
    staff = relationship("Staff")


class RefractionExam(Base):
    __tablename__ = "refraction_exams"

    id = Column(String(36), primary_key=True, default=_uuid)
    patient_id = Column(String(36), ForeignKey("patients.id", ondelete="CASCADE"), nullable=False, index=True)
    # Right eye
    sph_right = Column(Numeric(6, 2), nullable=True)
    cyl_right = Column(Numeric(6, 2), nullable=True)
    axis_right = Column(Integer, nullable=True)          # degrees 0-180
    # Left eye
    sph_left = Column(Numeric(6, 2), nullable=True)
    cyl_left = Column(Numeric(6, 2), nullable=True)
    axis_left = Column(Integer, nullable=True)
    # Binocular
    pd = Column(Numeric(5, 1), nullable=True)            # pupillary distance mm
    add_right = Column(Numeric(5, 2), nullable=True)     # reading add
    add_left = Column(Numeric(5, 2), nullable=True)
    notes = Column(Text, nullable=True)
    staff_id = Column(String(36), ForeignKey("staff.id", ondelete="SET NULL"), nullable=True)
    created_at = Column(DateTime(timezone=True), nullable=False, default=_now)

    # Relationships
    patient = relationship("Patient", back_populates="refraction_exams")
    staff = relationship("Staff")


class Consultation(Base):
    __tablename__ = "consultations"

    id = Column(String(36), primary_key=True, default=_uuid)
    patient_id = Column(String(36), ForeignKey("patients.id", ondelete="CASCADE"), nullable=False, index=True)
    group_number = Column(Integer, nullable=False)       # 1, 2, or 3
    recommendation = Column(Text, nullable=True)
    referral_hospital = Column(String(500), nullable=True)
    referral_date = Column(Date, nullable=True)
    notes = Column(Text, nullable=True)
    staff_id = Column(String(36), ForeignKey("staff.id", ondelete="SET NULL"), nullable=True)
    created_at = Column(DateTime(timezone=True), nullable=False, default=_now)

    # Relationships
    patient = relationship("Patient", back_populates="consultations")
    staff = relationship("Staff")


class Order(Base):
    __tablename__ = "orders"

    id = Column(String(36), primary_key=True, default=_uuid)
    patient_id = Column(String(36), ForeignKey("patients.id", ondelete="CASCADE"), nullable=False, index=True)
    total_amount = Column(Numeric(12, 2), nullable=False, default=0)
    paid_amount = Column(Numeric(12, 2), nullable=False, default=0)
    payment_status = Column(
        SAEnum(PaymentStatusEnum, name="payment_status_enum", native_enum=False),
        nullable=False,
        default=PaymentStatusEnum.pending,
    )
    payment_method = Column(
        SAEnum(PaymentMethodEnum, name="payment_method_enum", native_enum=False),
        nullable=True,
    )
    ipos_transaction_id = Column(String(255), nullable=True, index=True)
    ipos_payload = Column(JSON, nullable=True)
    notes = Column(Text, nullable=True)
    created_at = Column(DateTime(timezone=True), nullable=False, default=_now)
    updated_at = Column(DateTime(timezone=True), nullable=False, default=_now, onupdate=_now)

    # Relationships
    patient = relationship("Patient", back_populates="orders")
    items = relationship("OrderItem", back_populates="order", cascade="all, delete-orphan")


class OrderItem(Base):
    __tablename__ = "order_items"

    id = Column(String(36), primary_key=True, default=_uuid)
    order_id = Column(String(36), ForeignKey("orders.id", ondelete="CASCADE"), nullable=False, index=True)
    product_id = Column(String(36), ForeignKey("products.id", ondelete="RESTRICT"), nullable=False, index=True)
    quantity = Column(Integer, nullable=False, default=1)
    unit_price = Column(Numeric(12, 2), nullable=False)
    total_price = Column(Numeric(12, 2), nullable=False)

    # Relationships
    order = relationship("Order", back_populates="items")
    product = relationship("Product", back_populates="order_items")


class Appointment(Base):
    __tablename__ = "appointments"

    id = Column(String(36), primary_key=True, default=_uuid)
    patient_id = Column(String(36), ForeignKey("patients.id", ondelete="CASCADE"), nullable=False, index=True)
    appointment_type = Column(
        SAEnum(AppointmentTypeEnum, name="appointment_type_enum", native_enum=False),
        nullable=False,
    )
    scheduled_date = Column(DateTime(timezone=True), nullable=False)
    location = Column(String(500), nullable=True)
    notes = Column(Text, nullable=True)
    status = Column(
        SAEnum(AppointmentStatusEnum, name="appointment_status_enum", native_enum=False),
        nullable=False,
        default=AppointmentStatusEnum.scheduled,
    )
    created_at = Column(DateTime(timezone=True), nullable=False, default=_now)

    # Relationships
    patient = relationship("Patient", back_populates="appointments")


class Product(Base):
    __tablename__ = "products"

    id = Column(String(36), primary_key=True, default=_uuid)
    name = Column(String(255), nullable=False)
    category = Column(String(100), nullable=False)
    price = Column(Numeric(12, 2), nullable=False)
    unit = Column(String(50), nullable=False, default="pcs")
    stock = Column(Integer, nullable=False, default=0)
    created_at = Column(DateTime(timezone=True), nullable=False, default=_now)

    # Relationships
    order_items = relationship("OrderItem", back_populates="product")


class Staff(Base):
    __tablename__ = "staff"

    id = Column(String(36), primary_key=True, default=_uuid)
    name = Column(String(255), nullable=False)
    role = Column(String(100), nullable=False)
    created_at = Column(DateTime(timezone=True), nullable=False, default=_now)


class SyncQueue(Base):
    __tablename__ = "sync_queue"

    id = Column(Integer, primary_key=True, autoincrement=True)
    table_name = Column(String(100), nullable=False)
    record_id = Column(String(36), nullable=False)
    operation = Column(
        SAEnum(SyncOperationEnum, name="sync_operation_enum", native_enum=False),
        nullable=False,
    )
    payload = Column(JSON, nullable=True)
    status = Column(
        SAEnum(SyncQueueStatusEnum, name="sync_queue_status_enum", native_enum=False),
        nullable=False,
        default=SyncQueueStatusEnum.pending,
    )
    retry_count = Column(Integer, nullable=False, default=0)
    created_at = Column(DateTime(timezone=True), nullable=False, default=_now)
    processed_at = Column(DateTime(timezone=True), nullable=True)
