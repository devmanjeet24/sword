"""App settings, loaded from environment variables / backend/.env."""
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", extra="ignore")

    SECRET_KEY: str = "change-me-in-.env"  # used to sign JWTs - MUST be overridden in production
    DATABASE_URL: str = "sqlite:///./app.db"
    FRONTEND_URL: str = "http://localhost:3000"  # allowed CORS origin
    ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 60 * 24
    COOKIE_NAME: str = "access_token"
    COOKIE_SECURE: bool = False  # set True in production (HTTPS only)


settings = Settings()
