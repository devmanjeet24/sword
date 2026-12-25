"""Public read-only API used by the website. Responses are never cached, so admin edits show up at once."""
from fastapi import APIRouter, Depends, HTTPException, Query, Request, Response
from sqlalchemy import func, select
from sqlalchemy.orm import Session, selectinload

from app.core.config import settings
from app.db import get_db
from app.models import (
    AboutContent, Banner, Category, ContactSettings, HomeSection, Policy, Product,
    StoreSettings, Testimonial,
)
from app.routers.admin_content import ABOUT_SLUGS, POLICY_SLUGS
from app.schemas.order import OrderCreate, OrderPlaced
from app.services.orders import build_order, phone_key
from app.services.phone import full_number
from app.services.ratelimit import RateLimiter, client_ip


def _no_store(response: Response):
    response.headers["Cache-Control"] = "no-store"


router = APIRouter(prefix="/public", tags=["public"], dependencies=[Depends(_no_store)])


@router.get("/health")
def health():
    return {"status": "ok"}


def _product(p: Product) -> dict:
    on_sale = p.discount_price is not None and p.discount_price < p.price
    return {
        "id": p.id, "slug": p.slug, "name": p.name, "description": p.description,
        "features": list(p.features or []),
        "price": float(p.discount_price if on_sale else p.price),  # what the customer pays
        "original_price": float(p.price) if on_sale else None,  # struck-through price
        "in_stock": p.in_stock, "is_featured": p.is_featured,
        "images": [i.url for i in p.images],
        "category": {"slug": p.category.slug, "name": p.category.name} if p.category else None,
    }


def _category(c: Category) -> dict:
    return {"id": c.id, "slug": c.slug, "name": c.name, "description": c.description, "image_url": c.image_url}


def _visible_products():
    return (
        select(Product)
        .options(selectinload(Product.images), selectinload(Product.category))
        .outerjoin(Category, Product.category_id == Category.id)
        .where(Product.is_active.is_(True), (Category.id.is_(None)) | (Category.is_active.is_(True)))
    )


def _contact(ct: ContactSettings | None) -> dict:
    cc = ct.default_country_code if ct else "91"
    phone = full_number(ct.phone_number, cc) if ct else ""
    return {
        "phone": ct.phone_number if ct else "",  # shown as typed
        "phone_tel": f"+{phone}" if phone else "",  # for the tel: link
        "whatsapp": full_number(ct.whatsapp_number, cc) if ct else "",  # digits with country code, for wa.me
        "whatsapp_message": ct.whatsapp_message if ct else "",
        "email": ct.email if ct else "",
    }


@router.get("/site")
def site(db: Session = Depends(get_db)):
    """Everything the navbar, footer, floating buttons and page <head> need."""
    st = db.get(StoreSettings, 1)
    ct = db.get(ContactSettings, 1)
    cats = db.scalars(select(Category).where(Category.is_active.is_(True)).order_by(Category.sort_order, Category.id)).all()
    pages = {r.slug: bool(r.body_html.strip()) for r in db.scalars(select(AboutContent))}
    pages.update({r.slug: bool(r.content_html.strip()) for r in db.scalars(select(Policy))})
    return {
        "store": {
            "name": st.store_name if st else "", "tagline": st.tagline if st else "",
            "description": st.description if st else "", "logo_url": st.logo_url if st else "",
            "favicon_url": st.favicon_url if st else "", "footer_text": st.footer_text if st else "",
            "currency": (st.currency_symbol if st else "") or "₹",
        },
        "contact": _contact(ct),
        "payment": {
            "qr_url": st.payment_qr_url if st else "", "upi_id": st.payment_upi_id if st else "",
            "note": st.payment_note if st else "",
        },
        "categories": [_category(c) for c in cats],
        "has_banners": db.scalar(select(func.count(Banner.id)).where(Banner.is_active.is_(True))) > 0,
        "pages": pages,  # slug -> has content (the footer only links to pages that have content)
    }


@router.get("/home")
def home(db: Session = Depends(get_db)):
    banners = db.scalars(select(Banner).where(Banner.is_active.is_(True)).order_by(Banner.sort_order, Banner.id)).all()
    sections = {r.key: r for r in db.scalars(select(HomeSection))}
    featured = db.scalars(
        _visible_products().where(Product.is_featured.is_(True)).order_by(Product.sort_order, Product.id.desc()).limit(8)
    ).all()
    reviews = db.scalars(
        select(Testimonial).where(Testimonial.is_visible.is_(True)).order_by(Testimonial.sort_order, Testimonial.id)
    ).all()
    return {
        "banners": [{k: getattr(b, k) for k in ("id", "image_url", "eyebrow", "heading", "subtext", "button_text", "button_link")} for b in banners],
        "sections": {
            key: {k: getattr(r, k) for k in ("eyebrow", "title", "subtitle", "body", "image_url", "button_text", "button_link", "is_visible")}
            for key, r in sections.items()
        },
        "featured": [_product(p) for p in featured],
        "testimonials": [
            {"id": t.id, "name": t.name, "place": t.place, "photo_url": t.photo_url, "rating": t.rating, "review": t.review}
            for t in reviews
        ],
    }


@router.get("/products")
def products(category: str | None = Query(None, max_length=140), db: Session = Depends(get_db)):
    stmt = _visible_products().order_by(Product.sort_order, Product.id.desc())
    if category:
        stmt = stmt.where(Category.slug == category)
    return [_product(p) for p in db.scalars(stmt)]


@router.get("/products/{slug}")
def product(slug: str, db: Session = Depends(get_db)):
    p = db.scalar(_visible_products().where(Product.slug == slug))
    if p is None:
        raise HTTPException(404, "Product not found")
    related = []
    if p.category_id:
        related = db.scalars(
            _visible_products().where(Product.category_id == p.category_id, Product.id != p.id)
            .order_by(Product.sort_order, Product.id.desc()).limit(4)
        ).all()
    return {"product": _product(p), "related": [_product(r) for r in related]}


@router.get("/categories/{slug}")
def category(slug: str, db: Session = Depends(get_db)):
    c = db.scalar(select(Category).where(Category.slug == slug, Category.is_active.is_(True)))
    if c is None:
        raise HTTPException(404, "Category not found")
    return _category(c)


@router.get("/about/{slug}")
def about(slug: str, db: Session = Depends(get_db)):
    row = db.scalar(select(AboutContent).where(AboutContent.slug == slug)) if slug in ABOUT_SLUGS else None
    if row is None:
        return {"slug": slug, "title": "", "intro": "", "body_html": "", "image_url": ""}
    return {"slug": slug, "title": row.title, "intro": row.intro, "body_html": row.body_html, "image_url": row.image_url}


@router.get("/policies/{slug}")
def policy(slug: str, db: Session = Depends(get_db)):
    row = db.scalar(select(Policy).where(Policy.slug == slug)) if slug in POLICY_SLUGS else None
    if row is None:
        return {"slug": slug, "title": "", "content_html": ""}
    return {"slug": slug, "title": row.title, "content_html": row.content_html}


# ---------------- orders ----------------
# 10 orders per hour per visitor, and 5 per hour per phone number (stops one person flooding the shop).
orders_by_ip = RateLimiter(max_hits=settings.ORDERS_PER_HOUR_IP, window_seconds=60 * 60)
orders_by_phone = RateLimiter(max_hits=settings.ORDERS_PER_HOUR_PHONE, window_seconds=60 * 60)


@router.post("/orders", response_model=OrderPlaced, status_code=201)
def place_order(data: OrderCreate, request: Request, db: Session = Depends(get_db)):
    ip, phone = client_ip(request), phone_key(data.phone)
    if orders_by_ip.blocked(ip) or orders_by_phone.blocked(phone):
        raise HTTPException(429, "Too many orders in a short time. Please try again in a while, or contact us on WhatsApp.")
    orders_by_ip.hit(ip)
    orders_by_phone.hit(phone)
    order = build_order(db, data)
    return OrderPlaced(order_number=order.order_number, total=float(order.total))
