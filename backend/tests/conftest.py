"""Shared test setup.

Rules for every unit test:
  * a private in-memory SQLite database (never Neon, never backend/app.db)
  * the real backend/.env is NOT read (settings are forced to harmless values before the app is imported)
  * Cloudinary is replaced by a fake (no internet)
"""
import os
import tempfile

# ---- 1. settings must be fixed BEFORE `app` is imported --------------------------------------------------------
_TEST_ENV = {
    "DATABASE_URL": "sqlite://",
    "SECRET_KEY": "unit-test-secret-key-0123456789-abcdefghijklmnop",
    "FRONTEND_URL": "http://testserver",
    "COOKIE_SECURE": "false",
    "ADMIN_EMAIL": "",
    "ADMIN_PASSWORD": "",
    "CLOUDINARY_CLOUD_NAME": "",
    "CLOUDINARY_API_KEY": "",
    "CLOUDINARY_API_SECRET": "",
    "CLOUDINARY_FOLDER": "unit-test",
    "MAX_UPLOAD_MB": "8",
}
os.environ.update(_TEST_ENV)
_cwd = os.getcwd()
os.chdir(tempfile.mkdtemp())  # Settings looks for ".env" in the current folder: make that an empty folder
from app.core.config import settings  # noqa: E402

os.chdir(_cwd)

import io  # noqa: E402
from unittest.mock import MagicMock  # noqa: E402

import pytest  # noqa: E402
from fastapi.testclient import TestClient  # noqa: E402
from PIL import Image  # noqa: E402
from sqlalchemy import create_engine  # noqa: E402
from sqlalchemy.orm import sessionmaker  # noqa: E402
from sqlalchemy.pool import StaticPool  # noqa: E402

from app.core.security import hash_password  # noqa: E402
from app.db import Base, get_db  # noqa: E402
from app.main import app  # noqa: E402
from app.models import Category, Product, ProductImage, User  # noqa: E402
from app.routers import admin as admin_router  # noqa: E402
from app.routers import auth as auth_router  # noqa: E402
from app.routers import public as public_router  # noqa: E402

assert settings.DATABASE_URL == "sqlite://", "tests must never use a real database"

PASSWORD = "Correct-Horse-Battery-1"


@pytest.fixture()
def engine():
    eng = create_engine("sqlite://", connect_args={"check_same_thread": False}, poolclass=StaticPool)
    Base.metadata.create_all(eng)
    yield eng
    Base.metadata.drop_all(eng)
    eng.dispose()


@pytest.fixture()
def db(engine):
    Session = sessionmaker(bind=engine, autoflush=False, expire_on_commit=True)
    with Session() as s:
        yield s


@pytest.fixture()
def client(engine):
    """A browser-like client with no login. Each test gets its own empty database."""
    Session = sessionmaker(bind=engine, autoflush=False)

    def _get_db():
        s = Session()
        try:
            yield s
        finally:
            s.close()

    app.dependency_overrides[get_db] = _get_db
    with TestClient(app) as c:
        yield c
    app.dependency_overrides.clear()


@pytest.fixture(autouse=True)
def _reset_rate_limits():
    for limiter in (public_router.orders_by_ip, public_router.orders_by_phone):
        limiter.clear()
    auth_router._FAILS.clear()
    admin_router._PW_FAILS.clear()
    yield
    for limiter in (public_router.orders_by_ip, public_router.orders_by_phone):
        limiter.clear()
    auth_router._FAILS.clear()
    admin_router._PW_FAILS.clear()


@pytest.fixture(autouse=True)
def fake_cloudinary(monkeypatch):
    """No test can reach the internet: uploads/deletes go to a MagicMock that records the calls."""
    import cloudinary.uploader as up

    for k, v in {"CLOUDINARY_CLOUD_NAME": "demo", "CLOUDINARY_API_KEY": "123", "CLOUDINARY_API_SECRET": "abc"}.items():
        monkeypatch.setattr(settings, k, v)
    uploaded = MagicMock(side_effect=lambda data, **kw: {"secure_url": f"https://res.cloudinary.com/demo/image/upload/v1/{kw.get('folder', 'x')}/pic{len(data)}.webp"})
    destroyed = MagicMock(return_value={"result": "ok"})
    monkeypatch.setattr(up, "upload", uploaded)
    monkeypatch.setattr(up, "destroy", destroyed)
    return MagicMock(upload=uploaded, destroy=destroyed)


# ---------- users ----------
@pytest.fixture()
def make_user(db):
    def _make(email="user@example.com", role="user", password=PASSWORD, active=True) -> User:
        u = User(email=email.lower(), hashed_password=hash_password(password), role=role, is_active=active)
        db.add(u)
        db.commit()
        db.refresh(u)
        return u

    return _make


def login(c: TestClient, email: str, password: str = PASSWORD):
    return c.post("/api/auth/login", json={"email": email, "password": password})


@pytest.fixture()
def superadmin(make_user):
    return make_user("super@example.com", "superadmin")


@pytest.fixture()
def admin(make_user):
    return make_user("admin@example.com", "admin")


@pytest.fixture()
def normal_user(make_user):
    return make_user("customer@example.com", "user")


@pytest.fixture()
def super_client(client, superadmin):
    assert login(client, superadmin.email).status_code == 200
    return client


@pytest.fixture()
def admin_client(client, admin):
    assert login(client, admin.email).status_code == 200
    return client


@pytest.fixture()
def user_client(client, normal_user):
    assert login(client, normal_user.email).status_code == 200
    return client


# ---------- shop data ----------
@pytest.fixture()
def make_category(db):
    def _make(name="Katana", slug=None, active=True, sort_order=0) -> Category:
        c = Category(name=name, slug=slug or name.lower().replace(" ", "-"), is_active=active, sort_order=sort_order)
        db.add(c)
        db.commit()
        db.refresh(c)
        return c

    return _make


@pytest.fixture()
def make_product(db):
    def _make(name="Blade", slug=None, price=1000, discount=None, category=None, in_stock=True, active=True, featured=False, images=()) -> Product:
        p = Product(
            name=name, slug=slug or name.lower().replace(" ", "-"), price=price, discount_price=discount,
            category_id=category.id if category else None, in_stock=in_stock, is_active=active, is_featured=featured,
            description="", features=[],
        )
        p.images = [ProductImage(url=u, sort_order=i) for i, u in enumerate(images)]
        db.add(p)
        db.commit()
        db.refresh(p)
        return p

    return _make


def png_bytes(w=40, h=30, color=(200, 30, 30), fmt="PNG") -> bytes:
    buf = io.BytesIO()
    Image.new("RGB", (w, h), color).save(buf, format=fmt)
    return buf.getvalue()


@pytest.fixture()
def png():
    return png_bytes
