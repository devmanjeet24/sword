"""Placing an order: the server decides every price. Nothing money-related is taken from the browser."""
from datetime import datetime, timedelta, timezone
from decimal import Decimal

from fastapi import HTTPException
from sqlalchemy import func, select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session, selectinload

from app.models import Category, Order, Product
from app.schemas.order import MAX_QTY, OrderCreate
from app.services.phone import digits_only
from app.services.sanitize import clean_text

_IST = timezone(timedelta(hours=5, minutes=30))
_CENT = Decimal("0.01")


def _money(x: Decimal) -> Decimal:
    return x.quantize(_CENT)


def current_price(p: Product) -> Decimal:
    """What the customer pays today (the sale price while a sale is on)."""
    on_sale = p.discount_price is not None and p.discount_price < p.price
    return Decimal(p.discount_price if on_sale else p.price)


def _next_number(db: Session, attempt: int) -> str:
    prefix = f"ORD-{datetime.now(_IST).strftime('%Y%m%d')}-"
    count = db.scalar(select(func.count(Order.id)).where(Order.order_number.like(prefix + "%"))) or 0
    return f"{prefix}{count + 1 + attempt:04d}"


def build_order(db: Session, data: OrderCreate) -> Order:
    name = clean_text(data.customer_name)
    address = clean_text(data.address, multiline=True)
    note = clean_text(data.note, multiline=True)
    if len(name) < 2:
        raise HTTPException(422, "Please enter your name.")
    if len(address) < 10:
        raise HTTPException(422, "Please enter your full delivery address.")

    # the same product listed twice becomes one line
    wanted: dict[int, int] = {}
    for it in data.items:
        wanted[it.product_id] = wanted.get(it.product_id, 0) + it.qty
    for qty in wanted.values():
        if qty > MAX_QTY:
            raise HTTPException(422, f"You can order at most {MAX_QTY} of one product.")

    rows = db.scalars(
        select(Product).options(selectinload(Product.category)).where(Product.id.in_(wanted))
    ).all()
    by_id = {p.id: p for p in rows}

    items, subtotal = [], Decimal("0")
    for pid, qty in wanted.items():  # keeps the order the customer had
        p = by_id.get(pid)
        cat: Category | None = p.category if p else None
        if p is None or not p.is_active or (cat is not None and not cat.is_active):
            raise HTTPException(422, "One of the products in your cart is no longer available. Please remove it and try again.")
        if not p.in_stock:
            raise HTTPException(422, f"“{p.name}” is out of stock. Please remove it and try again.")
        unit = _money(current_price(p))
        line = _money(unit * qty)
        subtotal += line
        items.append({"product_id": p.id, "name": p.name, "unit_price": float(unit), "qty": qty, "line_total": float(line)})

    order = Order(
        customer_name=name, phone=data.phone.strip(), address=address, note=note,
        items=items, subtotal=_money(subtotal), total=_money(subtotal), status="new",
    )
    for attempt in range(6):  # two orders at the same moment can pick the same number: try the next one
        order.order_number = _next_number(db, attempt)
        db.add(order)
        try:
            db.commit()
            return order
        except IntegrityError:
            db.rollback()
    raise HTTPException(503, "Could not save your order right now. Please try again.")


def phone_key(phone: str) -> str:
    return digits_only(phone)[-10:]
