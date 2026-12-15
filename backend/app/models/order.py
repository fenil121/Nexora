
from datetime import datetime
from decimal import Decimal

from sqlalchemy import (
    Integer,
    String,
    DateTime,
    ForeignKey,
    Numeric,
    Text,
    func,
)
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.db.database import Base


class Order(Base):
    __tablename__ = "orders"

    id: Mapped[int] = mapped_column(
        Integer, primary_key=True, index=True
    )

    order_number: Mapped[str] = mapped_column(
    String(30),
    unique=True,
    nullable=False,
    index=True
    )

    user_id: Mapped[int] = mapped_column(
        ForeignKey("users.id"),
        nullable=False,
        index=True
    )

    address_id: Mapped[int | None] = mapped_column(
        ForeignKey("addresses.id", ondelete="SET NULL"),
        nullable=True
    )

    # Order status
    order_status: Mapped[str] = mapped_column(
        String(30), default="pending", nullable=False
    )

    # Payment details
    payment_method: Mapped[str] = mapped_column(
        String(30), default="cod", nullable=False
    )

    payment_status: Mapped[str] = mapped_column(
        String(30), default="pending", nullable=False
    )

    # Price details
    subtotal: Mapped[Decimal] = mapped_column(
        Numeric(10, 2), nullable=False
    )

    shipping_charge: Mapped[Decimal] = mapped_column(
        Numeric(10, 2), default=0, nullable=False
    )


    cod_handling_charge: Mapped[Decimal] = mapped_column(
        Numeric(10, 2),
        default=Decimal("0.00"),
        server_default="0.00",
        nullable=False
    )

    discount: Mapped[Decimal] = mapped_column(
        Numeric(10, 2), default=0, nullable=False
    )

    total_amount: Mapped[Decimal] = mapped_column(
        Numeric(10, 2), nullable=False
    )

    # Delivery address snapshot
    full_name: Mapped[str] = mapped_column(
        String(150), nullable=False
    )

    phone_number: Mapped[str] = mapped_column(
        String(15), nullable=False
    )

    house_number: Mapped[str] = mapped_column(
        String(100), nullable=False
    )

    street: Mapped[str] = mapped_column(
        String(200), nullable=False
    )

    landmark: Mapped[str | None] = mapped_column(
        String(200), nullable=True
    )

    city: Mapped[str] = mapped_column(
        String(100), nullable=False
    )

    state: Mapped[str] = mapped_column(
        String(100), nullable=False
    )

    pincode: Mapped[str] = mapped_column(
        String(10), nullable=False
    )

    country: Mapped[str] = mapped_column(
        String(100), nullable=False
    )

    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        server_default=func.now(),
        nullable=False
    )

    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        server_default=func.now(),
        onupdate=func.now(),
        nullable=False
    )

    # Relationships
    user = relationship("User")
    address = relationship("Address")

    items = relationship(
        "OrderItem",
        back_populates="order",
        cascade="all, delete-orphan"
    )
