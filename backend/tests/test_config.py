"""Settings rules (app/core/config.py): the live site must refuse to start with a weak secret."""
import pytest
from pydantic import ValidationError

from app.core.config import Settings


def make(**kw):
    return Settings(_env_file=None, **{"DATABASE_URL": "sqlite://", **kw})


class TestDatabaseUrl:
    def test_neon_url_is_switched_to_the_psycopg_driver(self):
        assert make(DATABASE_URL="postgresql://u:p@host/db?sslmode=require").DATABASE_URL.startswith("postgresql+psycopg://u:p@host/db")

    def test_old_postgres_scheme_is_accepted(self):
        assert make(DATABASE_URL="postgres://u:p@host/db").DATABASE_URL.startswith("postgresql+psycopg://")

    def test_quotes_and_spaces_pasted_from_the_dashboard_are_removed(self):
        assert make(DATABASE_URL=' "sqlite:///x.db" ').DATABASE_URL == "sqlite:///x.db"

    def test_database_url_is_required(self, monkeypatch):
        monkeypatch.delenv("DATABASE_URL")
        with pytest.raises(ValidationError):
            Settings(_env_file=None)


class TestProductionChecks:
    def test_secure_cookies_with_the_default_secret_refuse_to_start(self):
        with pytest.raises(ValidationError, match="SECRET_KEY"):
            make(COOKIE_SECURE=True, SECRET_KEY="change-me-in-.env")

    def test_secure_cookies_with_a_short_secret_refuse_to_start(self):
        with pytest.raises(ValidationError):
            make(COOKIE_SECURE=True, SECRET_KEY="x" * 31)

    def test_secure_cookies_with_a_long_secret_are_fine(self):
        assert make(COOKIE_SECURE=True, SECRET_KEY="x" * 32).COOKIE_SECURE is True

    def test_local_development_may_use_the_default(self):
        assert make(SECRET_KEY="change-me-in-.env").COOKIE_SECURE is False


class TestCloudinaryReady:
    def test_needs_all_three_values(self):
        assert not make().cloudinary_ready
        assert not make(CLOUDINARY_CLOUD_NAME="a", CLOUDINARY_API_KEY="b").cloudinary_ready
        assert make(CLOUDINARY_CLOUD_NAME="a", CLOUDINARY_API_KEY="b", CLOUDINARY_API_SECRET="c").cloudinary_ready


class TestProductionMode:
    def test_production_forces_secure_cookies(self):
        assert make(ENVIRONMENT="production", COOKIE_SECURE=False, SECRET_KEY="k" * 40).COOKIE_SECURE is True

    def test_production_refuses_default_or_short_key(self):
        with pytest.raises(ValueError):
            make(ENVIRONMENT="production", SECRET_KEY="change-me-in-.env")
        with pytest.raises(ValueError):
            make(ENVIRONMENT="production", SECRET_KEY="short")

    def test_unknown_environment_name_refused(self):
        with pytest.raises(ValueError):
            make(ENVIRONMENT="prod")

    def test_development_is_the_default(self):
        s = make()
        assert s.ENVIRONMENT == "development" and s.COOKIE_SECURE is False

    def test_cors_origins_come_from_env(self):
        s = make(FRONTEND_URL="https://shop.example.com/", ALLOWED_ORIGINS="https://a.example.com, https://b.example.com/ ,,https://shop.example.com")
        assert s.cors_origins == ["https://shop.example.com", "https://a.example.com", "https://b.example.com"]

    def test_order_limits_default(self):
        s = make()
        assert (s.ORDERS_PER_HOUR_IP, s.ORDERS_PER_HOUR_PHONE) == (10, 5)
