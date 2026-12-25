"""Pydantic request schemas refuse bad input (app/schemas/*.py)."""
import pytest
from pydantic import ValidationError

from app.schemas import content as c
from app.schemas.user import AdminCreate, PasswordChange


def bad(model, **data):
    with pytest.raises(ValidationError):
        model(**data)


PRODUCT = {"name": "Blade", "price": 100}


class TestProduct:
    def test_minimal_product_is_valid(self):
        p = c.ProductIn(**PRODUCT)
        assert p.in_stock and p.is_active and not p.is_featured and p.images == []

    @pytest.mark.parametrize("price", [0, -1, -0.01, 100_000_000, "abc", None])
    def test_bad_prices(self, price):
        bad(c.ProductIn, name="Blade", price=price)

    def test_missing_price_or_name(self):
        bad(c.ProductIn, name="Blade")
        bad(c.ProductIn, price=10)

    @pytest.mark.parametrize("name", ["", "   ", "x" * 201])
    def test_bad_names(self, name):
        bad(c.ProductIn, name=name, price=10)

    def test_name_is_trimmed(self):
        assert c.ProductIn(name="  Katana  ", price=10).name == "Katana"

    @pytest.mark.parametrize("slug", ["Bad Slug", "UPPER", "a_b", "-a", "a-", "a--b", "ü", "x" * 221])
    def test_bad_slugs(self, slug):
        bad(c.ProductIn, **PRODUCT, slug=slug)

    @pytest.mark.parametrize("slug", ["katana", "katana-2", "a1-b2-c3"])
    def test_good_slugs(self, slug):
        assert c.ProductIn(**PRODUCT, slug=slug).slug == slug

    def test_discount_price_must_be_positive(self):
        bad(c.ProductIn, **PRODUCT, discount_price=0)
        bad(c.ProductIn, **PRODUCT, discount_price=-5)

    def test_description_too_long(self):
        bad(c.ProductIn, **PRODUCT, description="x" * 10_001)

    def test_too_many_or_empty_highlights(self):
        bad(c.ProductIn, **PRODUCT, features=["x"] * 21)
        bad(c.ProductIn, **PRODUCT, features=[""])
        bad(c.ProductIn, **PRODUCT, features=["x" * 201])

    def test_too_many_images(self):
        bad(c.ProductIn, **PRODUCT, images=["https://a.example/x.png"] * 13)

    @pytest.mark.parametrize("url", ["http://a.example/x.png", "javascript:alert(1)", "//a.example/x.png", "/local.png", "data:image/png;base64,AAAA"])
    def test_images_must_be_https(self, url):
        bad(c.ProductIn, **PRODUCT, images=[url])

    def test_unknown_fields_are_refused(self):
        bad(c.ProductIn, **PRODUCT, is_admin=True)


class TestCategory:
    def test_name_required(self):
        bad(c.CategoryIn, name="")
        assert c.CategoryIn(name="Daggers").is_active is True

    def test_slug_pattern(self):
        bad(c.CategoryIn, name="x", slug="Not A Slug")

    def test_description_limit(self):
        bad(c.CategoryIn, name="x", description="y" * 501)


class TestBannerAndLinks:
    @pytest.mark.parametrize("link", ["/products", "https://x.com", "http://x.com", "tel:+911234567890", "mailto:a@b.com", ""])
    def test_safe_links(self, link):
        assert c.BannerIn(button_link=link).button_link == link

    @pytest.mark.parametrize("link", ["javascript:alert(1)", "//evil.example", "data:text/html,x", "ftp://x", "products", "vbscript:x"])
    def test_unsafe_links(self, link):
        bad(c.BannerIn, button_link=link)

    def test_text_limits(self):
        bad(c.BannerIn, heading="x" * 201)
        bad(c.BannerIn, subtext="x" * 501)


class TestStoreAndContact:
    @pytest.mark.parametrize("sym", ["₹", "$", "Rs", "ABC"])
    def test_currency_ok(self, sym):
        assert c.StoreSettingsIn(currency_symbol=sym).currency_symbol == sym

    @pytest.mark.parametrize("sym", ["", "   ", "ABCD"])
    def test_currency_bad(self, sym):
        bad(c.StoreSettingsIn, currency_symbol=sym)

    @pytest.mark.parametrize("n", ["98765 43210", "+91 98765-43210", "(022) 2345 6789", "919876543210", ""])
    def test_phone_ok(self, n):
        assert c.ContactSettingsIn(phone_number=n, whatsapp_number=n).phone_number == n

    @pytest.mark.parametrize("n", ["12345", "abcdefghij", "98765x43210", "9" * 16, "98765 43210; DROP TABLE"])
    def test_phone_bad(self, n):
        bad(c.ContactSettingsIn, whatsapp_number=n)

    @pytest.mark.parametrize("e", ["a@b.co", "first.last@shop.in", ""])
    def test_email_ok(self, e):
        assert c.ContactSettingsIn(email=e).email == e

    @pytest.mark.parametrize("e", ["plain", "a@b", "@b.com", "a b@c.com", "a@b .com"])
    def test_email_bad(self, e):
        bad(c.ContactSettingsIn, email=e)

    @pytest.mark.parametrize("code,expected", [("91", "91"), ("+91", "91"), ("0091", "91"), (" 1 ", "1")])
    def test_country_code_is_cleaned(self, code, expected):
        assert c.ContactSettingsIn(default_country_code=code).default_country_code == expected

    @pytest.mark.parametrize("code", ["", "abc", "1234", "+"])
    def test_country_code_bad(self, code):
        bad(c.ContactSettingsIn, default_country_code=code)


class TestPaymentSettings:
    @pytest.mark.parametrize("upi", ["shop@okaxis", "my.shop-1@ybl", "a_b@paytm", ""])
    def test_upi_ok(self, upi):
        assert c.PaymentSettingsIn(payment_upi_id=upi).payment_upi_id == upi

    @pytest.mark.parametrize("upi", ["noatsign", "a@", "@bank", "a b@bank", "a@1bank", "x@bank@evil", "<script>@x"])
    def test_upi_bad(self, upi):
        bad(c.PaymentSettingsIn, payment_upi_id=upi)

    def test_qr_must_be_https(self):
        bad(c.PaymentSettingsIn, payment_qr_url="http://x.example/qr.png")
        bad(c.PaymentSettingsIn, payment_qr_url="javascript:alert(1)")

    def test_note_limit(self):
        bad(c.PaymentSettingsIn, payment_note="x" * 501)


class TestTestimonial:
    @pytest.mark.parametrize("rating", [0, 6, -1])
    def test_rating_range(self, rating):
        bad(c.TestimonialIn, name="A", review="ok", rating=rating)

    def test_needs_name_and_review(self):
        bad(c.TestimonialIn, name="", review="ok")
        bad(c.TestimonialIn, name="A", review="")

    def test_default_rating_is_five(self):
        assert c.TestimonialIn(name="A", review="ok").rating == 5


class TestAdminUsers:
    def test_valid(self):
        assert AdminCreate(email="a@b.co", password="long-enough-pw").email == "a@b.co"

    def test_short_password(self):
        bad(AdminCreate, email="a@b.co", password="short")

    def test_password_boundaries(self):
        AdminCreate(email="a@b.co", password="x" * 10)
        bad(AdminCreate, email="a@b.co", password="x" * 9)
        bad(AdminCreate, email="a@b.co", password="x" * 129)

    @pytest.mark.parametrize("e", ["", "nope", "a@b", "a b@c.com", "x" * 250 + "@b.com"])
    def test_bad_email(self, e):
        bad(AdminCreate, email=e, password="long-enough-pw")

    def test_role_cannot_be_chosen(self):
        bad(AdminCreate, email="a@b.co", password="long-enough-pw", role="superadmin")

    def test_password_change(self):
        PasswordChange(current_password="x", new_password="y" * 10)
        bad(PasswordChange, current_password="", new_password="y" * 10)
        bad(PasswordChange, current_password="x", new_password="short")
        bad(PasswordChange, current_password="x", new_password="y" * 10, role="admin")


class TestReorderAndOthers:
    def test_reorder_ids_must_be_ints(self):
        bad(c.ReorderIn, ids=["a"])
        assert c.ReorderIn(ids=[3, 1, 2]).ids == [3, 1, 2]

    def test_home_section_limits(self):
        bad(c.HomeSectionIn, body="x" * 5001)

    def test_about_and_policy_limits(self):
        bad(c.AboutIn, body_html="x" * 100_001)
        bad(c.PolicyIn, content_html="x" * 100_001)
