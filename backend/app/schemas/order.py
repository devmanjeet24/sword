"""Order request / response shapes. The browser sends ONLY who is buying and which products + quantities:
prices and totals are always worked out by the server."""
from datetime import datetime
from typing import Annotated, Literal

from pydantic import AfterValidator, BaseModel, ConfigDict, Field, field_validator

from app.schemas.content import _phone

MAX_QTY = 10
Status = Literal["new", "paid", "shipped", "delivered", "cancelled"]
Phone = Annotated[str, Field(min_length=1, max_length=30), AfterValidator(_phone)]


class OrderItemIn(BaseModel):
    model_config = ConfigDict(extra="forbid")

    product_id: int = Field(gt=0)
    qty: int

    @field_validator("qty")
    @classmethod
    def _qty(cls, v: int) -> int:
        if not 1 <= v <= MAX_QTY:
            raise ValueError(f"Quantity must be between 1 and {MAX_QTY}")
        return v


class OrderCreate(BaseModel):
    model_config = ConfigDict(extra="forbid", str_strip_whitespace=True)

    customer_name: str = Field(min_length=2, max_length=120)
    phone: Phone
    address: str = Field(min_length=10, max_length=600)
    note: str = Field("", max_length=500)
    items: list[OrderItemIn] = Field(min_length=1, max_length=30)


class OrderPlaced(BaseModel):
    order_number: str
    total: float


class OrderItemOut(BaseModel):
    product_id: int
    name: str
    unit_price: float
    qty: int
    line_total: float


class OrderOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    order_number: str
    customer_name: str
    phone: str
    phone_tel: str = ""  # +<country><number> for a tel: link
    phone_whatsapp: str = ""  # digits for wa.me
    address: str
    note: str
    items: list[OrderItemOut]
    subtotal: float
    total: float
    status: str
    created_at: datetime
    updated_at: datetime


class OrderListOut(BaseModel):
    items: list[OrderOut]
    total: int
    page: int
    page_size: int
    pages: int


class OrderStatusIn(BaseModel):
    model_config = ConfigDict(extra="forbid")

    status: Status
