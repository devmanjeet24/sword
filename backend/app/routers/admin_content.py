"""Admin write API. Every route here requires a logged-in admin (see the router dependency)."""
from decimal import Decimal

from fastapi import APIRouter, Depends, File, HTTPException, Query, UploadFile
from sqlalchemy import func, select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session, selectinload

from app.core.deps import require_admin
from app.db import get_db
from app.models import (
    AboutContent, Banner, Category, ContactSettings, HomeSection, Order, Policy, Product,
    ProductImage, StoreSettings, Testimonial,
)
from app.schemas import content as s
from app.services.common import next_sort, slugify, unique_slug
from app.services.images import delete_image, upload_image
from app.services.sanitize import clean_html

router = APIRouter(prefix="/admin", tags=["admin-content"], dependencies=[Depends(require_admin)])

ABOUT_SLUGS = ("about", "our-story")
POLICY_SLUGS = ("terms", "refund-policy", "shipping-policy", "privacy-policy")
UPLOAD_FOLDERS = {"products", "banners", "categories", "testimonials", "settings", "about", "home", "policies"}


def _get_or_404(db: Session, model, id: int):
    obj = db.get(model, id)
    if obj is None:
        raise HTTPException(404, "Not found")
    return obj


def _single(db: Session, model):
    row = db.get(model, 1)
    if row is None:
        row = model(id=1)
        db.add(row)
        db.flush()
    return row


def _apply(obj, data: s.In, skip: set[str] = frozenset()):
    for k, v in data.model_dump().items():
        if k not in skip:
            setattr(obj, k, v)


def _reorder(db: Session, model, ids: list[int]):
    rows = {r.id: r for r in db.scalars(select(model).where(model.id.in_(ids)))}
    for i, id_ in enumerate(ids):
        if id_ in rows:
            rows[id_].sort_order = i
    db.commit()


# ---------------- upload ----------------
@router.post("/upload")
def upload(file: UploadFile = File(...), folder: str = Query("products")):
    if folder not in UPLOAD_FOLDERS:
        raise HTTPException(400, "Unknown folder")
    return {"url": upload_image(file, folder)}


# ---------------- store + contact settings ----------------
@router.get("/settings", response_model=s.StoreSettingsOut)
def get_settings(db: Session = Depends(get_db)):
    row = _single(db, StoreSettings)
    db.commit()
    return row


@router.put("/settings", response_model=s.StoreSettingsOut)
def put_settings(data: s.StoreSettingsIn, db: Session = Depends(get_db)):
    row = _single(db, StoreSettings)
    _apply(row, data)
    db.commit()
    return row


@router.get("/payment", response_model=s.PaymentSettingsOut)
def get_payment(db: Session = Depends(get_db)):
    row = _single(db, StoreSettings)
    db.commit()
    return row


@router.put("/payment", response_model=s.PaymentSettingsOut)
def put_payment(data: s.PaymentSettingsIn, db: Session = Depends(get_db)):
    row = _single(db, StoreSettings)
    old = row.payment_qr_url
    _apply(row, data)
    db.commit()
    if old and old != row.payment_qr_url:
        delete_image(old)  # free space on Cloudinary when the QR code is replaced
    return row


@router.get("/contact", response_model=s.ContactSettingsOut)
def get_contact(db: Session = Depends(get_db)):
    row = _single(db, ContactSettings)
    db.commit()
    return row


@router.put("/contact", response_model=s.ContactSettingsOut)
def put_contact(data: s.ContactSettingsIn, db: Session = Depends(get_db)):
    row = _single(db, ContactSettings)
    _apply(row, data)
    db.commit()
    return row


# ---------------- banners ----------------
@router.get("/banners", response_model=list[s.BannerOut])
def list_banners(db: Session = Depends(get_db)):
    return db.scalars(select(Banner).order_by(Banner.sort_order, Banner.id)).all()


@router.post("/banners", response_model=s.BannerOut, status_code=201)
def create_banner(data: s.BannerIn, db: Session = Depends(get_db)):
    row = Banner(sort_order=next_sort(db, Banner))
    _apply(row, data)
    db.add(row)
    db.commit()
    return row


@router.put("/banners/reorder", status_code=204)
def reorder_banners(data: s.ReorderIn, db: Session = Depends(get_db)):
    _reorder(db, Banner, data.ids)


@router.put("/banners/{id}", response_model=s.BannerOut)
def update_banner(id: int, data: s.BannerIn, db: Session = Depends(get_db)):
    row = _get_or_404(db, Banner, id)
    old = row.image_url
    _apply(row, data)
    db.commit()
    if old and old != row.image_url:
        delete_image(old)
    return row


@router.delete("/banners/{id}", status_code=204)
def delete_banner(id: int, db: Session = Depends(get_db)):
    row = _get_or_404(db, Banner, id)
    url = row.image_url
    db.delete(row)
    db.commit()
    delete_image(url)


# ---------------- home sections ----------------
@router.get("/home-sections", response_model=list[s.HomeSectionOut])
def list_sections(db: Session = Depends(get_db)):
    return db.scalars(select(HomeSection).order_by(HomeSection.id)).all()


@router.put("/home-sections/{key}", response_model=s.HomeSectionOut)
def update_section(key: str, data: s.HomeSectionIn, db: Session = Depends(get_db)):
    row = db.scalar(select(HomeSection).where(HomeSection.key == key))
    if row is None:
        raise HTTPException(404, "Unknown section")
    old = row.image_url
    _apply(row, data)
    db.commit()
    if old and old != row.image_url:
        delete_image(old)
    return row


# ---------------- categories ----------------
def _cat_out(db: Session, c: Category) -> s.CategoryOut:
    count = db.scalar(select(func.count(Product.id)).where(Product.category_id == c.id)) or 0
    return s.CategoryOut(id=c.id, name=c.name, slug=c.slug, description=c.description, image_url=c.image_url,
                         sort_order=c.sort_order, is_active=c.is_active, product_count=count)


@router.get("/categories", response_model=list[s.CategoryOut])
def list_categories(db: Session = Depends(get_db)):
    counts = dict(db.execute(select(Product.category_id, func.count(Product.id)).group_by(Product.category_id)).all())
    rows = db.scalars(select(Category).order_by(Category.sort_order, Category.id)).all()
    return [s.CategoryOut(id=c.id, name=c.name, slug=c.slug, description=c.description, image_url=c.image_url,
                          sort_order=c.sort_order, is_active=c.is_active, product_count=counts.get(c.id, 0)) for c in rows]


@router.post("/categories", response_model=s.CategoryOut, status_code=201)
def create_category(data: s.CategoryIn, db: Session = Depends(get_db)):
    row = Category(sort_order=next_sort(db, Category))
    _apply(row, data, skip={"slug"})
    row.slug = unique_slug(db, Category, data.slug or slugify(data.name))
    db.add(row)
    db.commit()
    return _cat_out(db, row)


@router.put("/categories/reorder", status_code=204)
def reorder_categories(data: s.ReorderIn, db: Session = Depends(get_db)):
    _reorder(db, Category, data.ids)


@router.put("/categories/{id}", response_model=s.CategoryOut)
def update_category(id: int, data: s.CategoryIn, db: Session = Depends(get_db)):
    row = _get_or_404(db, Category, id)
    old = row.image_url
    _apply(row, data, skip={"slug"})
    row.slug = unique_slug(db, Category, data.slug or row.slug, exclude_id=id)
    db.commit()
    if old and old != row.image_url:
        delete_image(old)
    return _cat_out(db, row)


@router.delete("/categories/{id}", status_code=204)
def delete_category(id: int, db: Session = Depends(get_db)):
    row = _get_or_404(db, Category, id)
    if db.scalar(select(func.count(Product.id)).where(Product.category_id == id)):
        raise HTTPException(409, "This category still has products. Move or delete those products first.")
    url = row.image_url
    db.delete(row)
    db.commit()
    delete_image(url)


# ---------------- products ----------------
def _product_out(p: Product) -> s.ProductAdminOut:
    return s.ProductAdminOut(
        id=p.id, name=p.name, slug=p.slug, category_id=p.category_id,
        category_name=p.category.name if p.category else None, description=p.description,
        features=list(p.features or []), price=float(p.price),
        discount_price=float(p.discount_price) if p.discount_price is not None else None,
        in_stock=p.in_stock, is_featured=p.is_featured, is_active=p.is_active,
        images=[i.url for i in p.images], updated_at=p.updated_at,
    )


def _check_product(db: Session, data: s.ProductIn):
    if data.discount_price is not None and data.discount_price >= data.price:
        raise HTTPException(422, "Discounted price must be lower than the regular price.")
    if data.category_id is not None and db.get(Category, data.category_id) is None:
        raise HTTPException(422, "Chosen category does not exist.")


def _fill_product(db: Session, p: Product, data: s.ProductIn) -> list[str]:
    """Copy fields + images onto p; returns image URLs that were removed."""
    _apply(p, data, skip={"slug", "images", "price", "discount_price"})
    p.price = Decimal(str(data.price))
    p.discount_price = Decimal(str(data.discount_price)) if data.discount_price is not None else None
    p.slug = unique_slug(db, Product, data.slug or p.slug or slugify(data.name), exclude_id=p.id)
    old = [i.url for i in p.images]
    p.images = [ProductImage(url=u, sort_order=i) for i, u in enumerate(data.images)]
    return [u for u in old if u not in data.images]


@router.get("/products", response_model=list[s.ProductAdminOut])
def list_products(q: str = Query("", max_length=100), db: Session = Depends(get_db)):
    stmt = select(Product).options(selectinload(Product.images), selectinload(Product.category)).order_by(Product.id.desc())
    if q.strip():
        stmt = stmt.where(Product.name.ilike(f"%{q.strip()}%"))
    return [_product_out(p) for p in db.scalars(stmt)]


@router.get("/products/{id}", response_model=s.ProductAdminOut)
def get_product(id: int, db: Session = Depends(get_db)):
    return _product_out(_get_or_404(db, Product, id))


@router.post("/products", response_model=s.ProductAdminOut, status_code=201)
def create_product(data: s.ProductIn, db: Session = Depends(get_db)):
    _check_product(db, data)
    p = Product(slug="")
    _fill_product(db, p, data)
    db.add(p)
    db.commit()
    return _product_out(p)


@router.put("/products/{id}", response_model=s.ProductAdminOut)
def update_product(id: int, data: s.ProductIn, db: Session = Depends(get_db)):
    p = _get_or_404(db, Product, id)
    _check_product(db, data)
    removed = _fill_product(db, p, data)
    db.commit()
    for u in removed:
        delete_image(u)
    return _product_out(p)


@router.delete("/products/{id}", status_code=204)
def delete_product(id: int, db: Session = Depends(get_db)):
    p = _get_or_404(db, Product, id)
    urls = [i.url for i in p.images]
    db.delete(p)
    db.commit()
    for u in urls:
        delete_image(u)


# ---------------- testimonials ----------------
@router.get("/testimonials", response_model=list[s.TestimonialOut])
def list_testimonials(db: Session = Depends(get_db)):
    return db.scalars(select(Testimonial).order_by(Testimonial.sort_order, Testimonial.id)).all()


@router.post("/testimonials", response_model=s.TestimonialOut, status_code=201)
def create_testimonial(data: s.TestimonialIn, db: Session = Depends(get_db)):
    row = Testimonial(sort_order=next_sort(db, Testimonial))
    _apply(row, data)
    db.add(row)
    db.commit()
    return row


@router.put("/testimonials/reorder", status_code=204)
def reorder_testimonials(data: s.ReorderIn, db: Session = Depends(get_db)):
    _reorder(db, Testimonial, data.ids)


@router.put("/testimonials/{id}", response_model=s.TestimonialOut)
def update_testimonial(id: int, data: s.TestimonialIn, db: Session = Depends(get_db)):
    row = _get_or_404(db, Testimonial, id)
    old = row.photo_url
    _apply(row, data)
    db.commit()
    if old and old != row.photo_url:
        delete_image(old)
    return row


@router.delete("/testimonials/{id}", status_code=204)
def delete_testimonial(id: int, db: Session = Depends(get_db)):
    row = _get_or_404(db, Testimonial, id)
    url = row.photo_url
    db.delete(row)
    db.commit()
    delete_image(url)


# ---------------- about + policies ----------------
def _slug_row(db: Session, model, slug: str, allowed: tuple[str, ...]):
    if slug not in allowed:
        raise HTTPException(404, "Unknown page")
    row = db.scalar(select(model).where(model.slug == slug))
    if row is None:
        row = model(slug=slug)
        db.add(row)
        db.flush()
    return row


@router.get("/about/{slug}", response_model=s.AboutOut)
def get_about(slug: str, db: Session = Depends(get_db)):
    row = _slug_row(db, AboutContent, slug, ABOUT_SLUGS)
    db.commit()
    return row


@router.put("/about/{slug}", response_model=s.AboutOut)
def put_about(slug: str, data: s.AboutIn, db: Session = Depends(get_db)):
    row = _slug_row(db, AboutContent, slug, ABOUT_SLUGS)
    old = row.image_url
    _apply(row, data, skip={"body_html"})
    row.body_html = clean_html(data.body_html)
    db.commit()
    if old and old != row.image_url:
        delete_image(old)
    return row


@router.get("/policies/{slug}", response_model=s.PolicyOut)
def get_policy(slug: str, db: Session = Depends(get_db)):
    row = _slug_row(db, Policy, slug, POLICY_SLUGS)
    db.commit()
    return row


@router.put("/policies/{slug}", response_model=s.PolicyOut)
def put_policy(slug: str, data: s.PolicyIn, db: Session = Depends(get_db)):
    row = _slug_row(db, Policy, slug, POLICY_SLUGS)
    row.title = data.title
    row.content_html = clean_html(data.content_html)
    db.commit()
    return row


# ---------------- dashboard ----------------
@router.get("/summary")
def summary(db: Session = Depends(get_db)):
    def count(model, *where):
        return db.scalar(select(func.count(model.id)).where(*where)) or 0
    contact = db.get(ContactSettings, 1)
    store = db.get(StoreSettings, 1)
    from app.core.config import settings as cfg
    return {
        "products": count(Product), "categories": count(Category), "banners": count(Banner),
        "testimonials": count(Testimonial),
        "new_orders": count(Order, Order.status == "new"),
        "store_name_set": bool(store and store.store_name.strip()),
        "logo_set": bool(store and store.logo_url.strip()),
        "payment_set": bool(store and store.payment_qr_url.strip()),
        "contact_set": bool(contact and (contact.phone_number or contact.whatsapp_number)),
        "images_ready": cfg.cloudinary_ready,
    }
