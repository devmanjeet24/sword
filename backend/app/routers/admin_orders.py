"""Admin: see and manage customer orders. Every route needs a logged-in admin (router dependency)."""
import math

from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy import func, or_, select
from sqlalchemy.orm import Session

from app.core.deps import require_admin
from app.db import get_db
from app.models import ContactSettings, Order
from app.schemas.order import OrderListOut, OrderOut, OrderStatusIn
from app.services.phone import full_number

router = APIRouter(prefix="/admin/orders", tags=["admin-orders"], dependencies=[Depends(require_admin)])


def _out(db: Session, o: Order, country: str | None = None) -> OrderOut:
    if country is None:
        ct = db.get(ContactSettings, 1)
        country = ct.default_country_code if ct else "91"
    full = full_number(o.phone, country)
    out = OrderOut.model_validate(o)
    out.phone_tel = f"+{full}" if full else ""
    out.phone_whatsapp = full
    return out


@router.get("", response_model=OrderListOut)
def list_orders(
    q: str = Query("", max_length=100),
    status: str = Query("", max_length=20),
    page: int = Query(1, ge=1, le=100_000),
    page_size: int = Query(20, ge=1, le=100),
    db: Session = Depends(get_db),
):
    if status and status not in ("new", "paid", "shipped", "delivered", "cancelled"):
        raise HTTPException(422, "Unknown status")
    stmt = select(Order)
    if status:
        stmt = stmt.where(Order.status == status)
    if q.strip():
        like = f"%{q.strip()}%"
        stmt = stmt.where(or_(Order.order_number.ilike(like), Order.customer_name.ilike(like), Order.phone.ilike(like)))
    total = db.scalar(select(func.count()).select_from(stmt.subquery())) or 0
    rows = db.scalars(stmt.order_by(Order.created_at.desc(), Order.id.desc()).limit(page_size).offset((page - 1) * page_size)).all()
    ct = db.get(ContactSettings, 1)
    country = ct.default_country_code if ct else "91"
    return OrderListOut(items=[_out(db, o, country) for o in rows], total=total, page=page, page_size=page_size, pages=max(1, math.ceil(total / page_size)))


@router.get("/{id}", response_model=OrderOut)
def get_order(id: int, db: Session = Depends(get_db)):
    o = db.get(Order, id)
    if o is None:
        raise HTTPException(404, "Order not found")
    return _out(db, o)


@router.patch("/{id}/status", response_model=OrderOut)
def set_status(id: int, data: OrderStatusIn, db: Session = Depends(get_db)):
    o = db.get(Order, id)
    if o is None:
        raise HTTPException(404, "Order not found")
    o.status = data.status
    db.commit()
    return _out(db, o)
