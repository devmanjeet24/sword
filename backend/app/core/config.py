"""App settings, loaded from environment variables / backend/.env."""
from pydantic import field_validator
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", extra="ignore")

    SECRET_KEY: str = "change-me-in-.env"  # used to sign JWTs - MUST be overridden in production
    # Neon connection string (or sqlite:///./app.db for a throw-away local test).
    DATABASE_URL: str
    FRONTEND_URL: str = "http://localhost:3000"  # allowed CORS origin
    ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 60 * 24
    COOKIE_NAME: str = "access_token"
    COOKIE_SECURE: bool = False  # set True in production (HTTPS only)

    # Used only by `python -m scripts.seed` to create the first admin.
    ADMIN_EMAIL: str = ""
    ADMIN_PASSWORD: str = ""

    # Cloudinary (free plan). Images are stored there; only URLs go in the database.
    CLOUDINARY_CLOUD_NAME: str = ""
    CLOUDINARY_API_KEY: str = ""
    CLOUDINARY_API_SECRET: str = ""
    CLOUDINARY_FOLDER: str = "sword"
    MAX_UPLOAD_MB: int = 8  # reject bigger files before processing
    MAX_IMAGE_WIDTH: int = 1200  # images are shrunk to this width before upload

    @field_validator("DATABASE_URL")
    @classmethod
    def _normalise_db_url(cls, v: str) -> str:
        v = v.strip().strip('"').strip("'")
        # Neon gives "postgresql://..."; SQLAlchemy needs to be told to use the psycopg driver.
        if v.startswith("postgres://"):
            v = "postgresql://" + v[len("postgres://"):]
        if v.startswith("postgresql://"):
            v = "postgresql+psycopg://" + v[len("postgresql://"):]
        return v

    @property
    def cloudinary_ready(self) -> bool:
        return bool(self.CLOUDINARY_CLOUD_NAME and self.CLOUDINARY_API_KEY and self.CLOUDINARY_API_SECRET)


settings = Settings()
