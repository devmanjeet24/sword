"""App settings, loaded from environment variables / backend/.env."""
from pydantic import field_validator, model_validator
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
    # "production" on the live server: forces secure cookies and refuses weak settings. "development" on your laptop.
    ENVIRONMENT: str = "development"
    # Extra browser origins allowed to call the API directly (comma separated). FRONTEND_URL is always allowed.
    ALLOWED_ORIGINS: str = ""
    # true only when our own Nginx sits in front (it sets X-Forwarded-For). Used for per-visitor limits.
    TRUST_PROXY_HEADERS: bool = False
    # How many orders one visitor (IP) / one phone number may place per hour. Keep the defaults on the live site.
    ORDERS_PER_HOUR_IP: int = 10
    ORDERS_PER_HOUR_PHONE: int = 5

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

    @model_validator(mode="after")
    def _production_checks(self):
        if self.ENVIRONMENT.lower() not in ("development", "production"):
            raise ValueError('ENVIRONMENT must be "development" or "production"')
        # On the live site the login cookie is ALWAYS https-only, whatever COOKIE_SECURE says.
        if self.ENVIRONMENT.lower() == "production":
            self.COOKIE_SECURE = True
        # COOKIE_SECURE=true means "this is the live https site": refuse to start with a weak signing key.
        if self.COOKIE_SECURE and (self.SECRET_KEY == "change-me-in-.env" or len(self.SECRET_KEY) < 32):
            raise ValueError("SECRET_KEY must be a random text of at least 32 characters (see .env.example)")
        return self

    @property
    def cors_origins(self) -> list[str]:
        extra = [o.strip().rstrip("/") for o in self.ALLOWED_ORIGINS.split(",") if o.strip()]
        return list(dict.fromkeys([self.FRONTEND_URL.rstrip("/"), *extra]))

    @property
    def cloudinary_ready(self) -> bool:
        return bool(self.CLOUDINARY_CLOUD_NAME and self.CLOUDINARY_API_KEY and self.CLOUDINARY_API_SECRET)


settings = Settings()
