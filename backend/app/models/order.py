"""Customer orders. Prices are a SNAPSHOT taken when the order is placed, so later price changes never alter old orders."""
from decimal import Decimal

from sqlalchemy import JSON, Index, Integer, Numeric, String, Text
from sqlalchemy.orm import Mapped, mapped_column

from app.db import Base
from app.models.content import TimestampMixin

ORDER_STATUSES = ("new", "paid", "shipped", "delivered", "cancelled")


class Order(TimestampMixin, Base):
    __tablename__ = "orders"
    __table_args__ = (Index("ix_orders_status_created", "status", "created_at"),)
    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    order_number: Mapped[str] = mapped_column(String(30), unique=True, index=True)  # ORD-YYYYMMDD-0001
    customer_name: Mapped[str] = mapped_column(String(120))
    phone: Mapped[str] = mapped_column(String(30))
    address: Mapped[str] = mapped_column(Text)
    note: Mapped[str] = mapped_column(String(500), default="")
    # [{"product_id": 1, "name": "Katana", "unit_price": 1200.0, "qty": 2, "line_total": 2400.0}, ...]
    items: Mapped[list] = mapped_column(JSON, default=list)
    subtotal: Mapped[Decimal] = mapped_column(Numeric(10, 2))
    total: Mapped[Decimal] = mapped_column(Numeric(10, 2))
    status: Mapped[str] = mapped_column(String(20), default="new", index=True)  # see ORDER_STATUSES
