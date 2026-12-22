"""Request / response shapes for admin and public APIs (with input validation)."""
import re
from datetime import datetime
from typing import Annotated

from pydantic import AfterValidator, BaseModel, ConfigDict, Field, StringConstraints

from app.services.phone import clean_country_code, valid_length

Str = Annotated[str, StringConstraints(strip_whitespace=True)]


def _image_url(v: str) -> str:
    v = v.strip()
    if v and not v.startswith("https://"):
        raise ValueError("Image address must start with https://")
    return v


def _link(v: str) -> str:
    v = v.strip()
    if v and not (v.startswith("/") and not v.startswith("//")) and not v.startswith(("https://", "http://", "tel:", "mailto:")):
        raise ValueError("Link must start with /, https://, http://, tel: or mailto:")
    return v


def _phone(v: str) -> str:
    v = v.strip()
    allowed = set("+0123456789 -()")
    if v and not set(v) <= allowed:
        raise ValueError("Phone number may only contain digits, spaces, + - ( )")
    if v and not valid_length(v):
        raise ValueError("Enter a 10-digit number, or the full number with country code (10 to 15 digits)")
    return v


def _country_code(v: str) -> str:
    code = clean_country_code(v)
    if not code:
        raise ValueError("Country code must be 1 to 3 digits, for example 91")
    return code


def _currency(v: str) -> str:
    v = v.strip()
    if not 1 <= len(v) <= 3:
        raise ValueError("Currency symbol must be 1 to 3 characters, for example ₹ or $")
    return v


ImageUrl = Annotated[str, Field(max_length=500), AfterValidator(_image_url)]
Link = Annotated[str, Field(max_length=500), AfterValidator(_link)]


class In(BaseModel):
    model_config = ConfigDict(extra="forbid", str_strip_whitespace=True)


class Out(BaseModel):
    model_config = ConfigDict(from_attributes=True)


# ---------- settings ----------
class StoreSettingsIn(In):
    store_name: str = Field("", max_length=120)
    tagline: str = Field("", max_length=200)
    description: str = Field("", max_length=500)
    logo_url: ImageUrl = ""
    favicon_url: ImageUrl = ""
    footer_text: str = Field("", max_length=500)
    currency_symbol: Annotated[str, Field(max_length=10), AfterValidator(_currency)] = "₹"


class StoreSettingsOut(Out, StoreSettingsIn):
    pass


def _upi(v: str) -> str:
    v = v.strip()
    if v and not re.fullmatch(r"[A-Za-z0-9._-]{2,64}@[A-Za-z][A-Za-z0-9.-]{1,63}", v):
        raise ValueError("UPI ID looks like name@bank, for example shop@okaxis")
    return v


class PaymentSettingsIn(In):
    payment_qr_url: ImageUrl = ""
    payment_upi_id: Annotated[str, Field(max_length=100), AfterValidator(_upi)] = ""
    payment_note: str = Field("", max_length=500)


class PaymentSettingsOut(Out, PaymentSettingsIn):
    pass


class ContactSettingsIn(In):
    phone_number: Annotated[str, Field(max_length=30), AfterValidator(_phone)] = ""
    whatsapp_number: Annotated[str, Field(max_length=30), AfterValidator(_phone)] = ""
    default_country_code: Annotated[str, Field(max_length=6), AfterValidator(_country_code)] = "91"
    whatsapp_message: str = Field("", max_length=500)
    email: str = Field("", max_length=255, pattern=r"^$|^[^@\s]+@[^@\s]+\.[^@\s]+$")


class ContactSettingsOut(Out, ContactSettingsIn):
    pass


# ---------- banners ----------
class BannerIn(In):
    image_url: ImageUrl = ""
    eyebrow: str = Field("", max_length=120)
    heading: str = Field("", max_length=200)
    subtext: str = Field("", max_length=500)
    button_text: str = Field("", max_length=60)
    button_link: Link = ""
    is_active: bool = True


class BannerOut(Out, BannerIn):
    id: int
    sort_order: int


# ---------- home sections ----------
class HomeSectionIn(In):
    eyebrow: str = Field("", max_length=120)
    title: str = Field("", max_length=200)
    subtitle: str = Field("", max_length=500)
    body: str = Field("", max_length=5000)
    image_url: ImageUrl = ""
    button_text: str = Field("", max_length=60)
    button_link: Link = ""
    is_visible: bool = True


class HomeSectionOut(Out, HomeSectionIn):
    id: int
    key: str


# ---------- categories ----------
class CategoryIn(In):
    name: str = Field(min_length=1, max_length=120)
    slug: str | None = Field(None, max_length=140, pattern=r"^[a-z0-9]+(?:-[a-z0-9]+)*$")
    description: str = Field("", max_length=500)
    image_url: ImageUrl = ""
    is_active: bool = True


class CategoryOut(Out):
    id: int
    name: str
    slug: str
    description: str
    image_url: str
    sort_order: int
    is_active: bool
    product_count: int = 0


class ReorderIn(In):
    ids: list[int] = Field(max_length=1000)


# ---------- products ----------
class ProductIn(In):
    name: str = Field(min_length=1, max_length=200)
    slug: str | None = Field(None, max_length=220, pattern=r"^[a-z0-9]+(?:-[a-z0-9]+)*$")
    category_id: int | None = None
    description: str = Field("", max_length=10000)
    features: list[Annotated[str, Field(min_length=1, max_length=200)]] = Field(default_factory=list, max_length=20)
    price: float = Field(gt=0, lt=100_000_000)
    discount_price: float | None = Field(None, gt=0, lt=100_000_000)
    in_stock: bool = True
    is_featured: bool = False
    is_active: bool = True
    images: list[ImageUrl] = Field(default_factory=list, max_length=12)  # in display order


class ProductAdminOut(Out):
    id: int
    name: str
    slug: str
    category_id: int | None
    category_name: str | None = None
    description: str
    features: list[str]
    price: float
    discount_price: float | None
    in_stock: bool
    is_featured: bool
    is_active: bool
    images: list[str]
    updated_at: datetime


# ---------- testimonials ----------
class TestimonialIn(In):
    name: str = Field(min_length=1, max_length=120)
    place: str = Field("", max_length=120)
    photo_url: ImageUrl = ""
    rating: int = Field(5, ge=1, le=5)
    review: str = Field(min_length=1, max_length=2000)
    is_visible: bool = True


class TestimonialOut(Out, TestimonialIn):
    id: int
    sort_order: int


# ---------- about / policies ----------
class AboutIn(In):
    title: str = Field("", max_length=200)
    intro: str = Field("", max_length=500)
    body_html: str = Field("", max_length=100_000)
    image_url: ImageUrl = ""


class AboutOut(Out, AboutIn):
    slug: str


class PolicyIn(In):
    title: str = Field("", max_length=200)
    content_html: str = Field("", max_length=100_000)


class PolicyOut(Out, PolicyIn):
    slug: str
