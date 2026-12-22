"""All storefront content tables. Everything the website shows lives here."""
from datetime import datetime, timezone
from decimal import Decimal

from sqlalchemy import JSON, Boolean, DateTime, ForeignKey, Index, Integer, Numeric, String, Text
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.db import Base


def _now() -> datetime:
    return datetime.now(timezone.utc)


class TimestampMixin:
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_now)
    updated_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_now, onupdate=_now)


class StoreSettings(TimestampMixin, Base):
    """Single row (id=1): store identity."""
    __tablename__ = "store_settings"
    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    store_name: Mapped[str] = mapped_column(String(120), default="")
    tagline: Mapped[str] = mapped_column(String(200), default="")
    description: Mapped[str] = mapped_column(String(500), default="")  # SEO description + footer blurb
    logo_url: Mapped[str] = mapped_column(String(500), default="")
    favicon_url: Mapped[str] = mapped_column(String(500), default="")
    footer_text: Mapped[str] = mapped_column(String(500), default="")
    currency_symbol: Mapped[str] = mapped_column(String(8), default="₹")
    # Payment: the owner's own QR code (an image). No payment gateway is involved.
    payment_qr_url: Mapped[str] = mapped_column(String(500), default="", server_default="")
    payment_upi_id: Mapped[str] = mapped_column(String(100), default="", server_default="")
    payment_note: Mapped[str] = mapped_column(String(500), default="", server_default="")


class ContactSettings(TimestampMixin, Base):
    """Single row (id=1): where the Call / WhatsApp icons point."""
    __tablename__ = "contact_settings"
    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    phone_number: Mapped[str] = mapped_column(String(30), default="")
    whatsapp_number: Mapped[str] = mapped_column(String(30), default="")  # as typed; full number is worked out on read
    default_country_code: Mapped[str] = mapped_column(String(6), default="91", server_default="91")
    whatsapp_message: Mapped[str] = mapped_column(String(500), default="")
    email: Mapped[str] = mapped_column(String(255), default="")


class Banner(TimestampMixin, Base):
    __tablename__ = "banners"
    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    image_url: Mapped[str] = mapped_column(String(500), default="")
    eyebrow: Mapped[str] = mapped_column(String(120), default="")
    heading: Mapped[str] = mapped_column(String(200), default="")
    subtext: Mapped[str] = mapped_column(String(500), default="")
    button_text: Mapped[str] = mapped_column(String(60), default="")
    button_link: Mapped[str] = mapped_column(String(500), default="")
    sort_order: Mapped[int] = mapped_column(Integer, default=0, index=True)
    is_active: Mapped[bool] = mapped_column(Boolean, default=True)


class HomeSection(TimestampMixin, Base):
    """One row per home-page block. `key` is fixed: categories, featured, craft, testimonials."""
    __tablename__ = "home_sections"
    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    key: Mapped[str] = mapped_column(String(40), unique=True)
    eyebrow: Mapped[str] = mapped_column(String(120), default="")
    title: Mapped[str] = mapped_column(String(200), default="")
    subtitle: Mapped[str] = mapped_column(String(500), default="")
    body: Mapped[str] = mapped_column(Text, default="")  # used by the "craft" block
    image_url: Mapped[str] = mapped_column(String(500), default="")
    button_text: Mapped[str] = mapped_column(String(60), default="")
    button_link: Mapped[str] = mapped_column(String(500), default="")
    is_visible: Mapped[bool] = mapped_column(Boolean, default=True)


class Category(TimestampMixin, Base):
    __tablename__ = "categories"
    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    name: Mapped[str] = mapped_column(String(120))
    slug: Mapped[str] = mapped_column(String(140), unique=True, index=True)
    description: Mapped[str] = mapped_column(String(500), default="")
    image_url: Mapped[str] = mapped_column(String(500), default="")
    sort_order: Mapped[int] = mapped_column(Integer, default=0, index=True)
    is_active: Mapped[bool] = mapped_column(Boolean, default=True)

    products: Mapped[list["Product"]] = relationship(back_populates="category")


class Product(TimestampMixin, Base):
    __tablename__ = "products"
    __table_args__ = (Index("ix_products_category_active", "category_id", "is_active"),)
    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    # RESTRICT: a category that still has products cannot be deleted by accident.
    category_id: Mapped[int | None] = mapped_column(ForeignKey("categories.id", ondelete="RESTRICT"), nullable=True)
    name: Mapped[str] = mapped_column(String(200))
    slug: Mapped[str] = mapped_column(String(220), unique=True, index=True)
    description: Mapped[str] = mapped_column(Text, default="")
    features: Mapped[list] = mapped_column(JSON, default=list)  # list of short bullet strings
    price: Mapped[Decimal] = mapped_column(Numeric(10, 2))  # regular price
    discount_price: Mapped[Decimal | None] = mapped_column(Numeric(10, 2), nullable=True)  # sale price (optional)
    in_stock: Mapped[bool] = mapped_column(Boolean, default=True)
    is_featured: Mapped[bool] = mapped_column(Boolean, default=False, index=True)
    is_active: Mapped[bool] = mapped_column(Boolean, default=True)  # hidden products are not shown on the site
    sort_order: Mapped[int] = mapped_column(Integer, default=0)

    category: Mapped[Category | None] = relationship(back_populates="products")
    images: Mapped[list["ProductImage"]] = relationship(
        back_populates="product", cascade="all, delete-orphan", order_by="ProductImage.sort_order, ProductImage.id"
    )


class ProductImage(Base):
    __tablename__ = "product_images"
    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    product_id: Mapped[int] = mapped_column(ForeignKey("products.id", ondelete="CASCADE"), index=True)
    url: Mapped[str] = mapped_column(String(500))
    sort_order: Mapped[int] = mapped_column(Integer, default=0)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_now)

    product: Mapped[Product] = relationship(back_populates="images")


class Testimonial(TimestampMixin, Base):
    __tablename__ = "testimonials"
    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    name: Mapped[str] = mapped_column(String(120))
    place: Mapped[str] = mapped_column(String(120), default="")
    photo_url: Mapped[str] = mapped_column(String(500), default="")
    rating: Mapped[int] = mapped_column(Integer, default=5)
    review: Mapped[str] = mapped_column(Text)
    is_visible: Mapped[bool] = mapped_column(Boolean, default=True)
    sort_order: Mapped[int] = mapped_column(Integer, default=0, index=True)


class AboutContent(TimestampMixin, Base):
    """Rows keyed by slug: 'about' and 'our-story'."""
    __tablename__ = "about_content"
    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    slug: Mapped[str] = mapped_column(String(40), unique=True)
    title: Mapped[str] = mapped_column(String(200), default="")
    intro: Mapped[str] = mapped_column(String(500), default="")
    body_html: Mapped[str] = mapped_column(Text, default="")  # sanitised rich text
    image_url: Mapped[str] = mapped_column(String(500), default="")


class Policy(TimestampMixin, Base):
    """Rows keyed by slug: terms, refund-policy, shipping-policy, privacy-policy."""
    __tablename__ = "policies"
    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    slug: Mapped[str] = mapped_column(String(40), unique=True)
    title: Mapped[str] = mapped_column(String(200), default="")
    content_html: Mapped[str] = mapped_column(Text, default="")  # sanitised rich text
