"""FastAPI entrypoint. Run from backend/:  uvicorn app.main:app --reload"""
from contextlib import asynccontextmanager

from fastapi import APIRouter, FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app import models  # noqa: F401  (registers tables)
from app.core.config import settings
from app.db import Base, engine
from app.routers import admin, auth, public


@asynccontextmanager
async def lifespan(app: FastAPI):
    Base.metadata.create_all(bind=engine)  # create tables on startup (use Alembic later)
    yield


app = FastAPI(title="Sword API", lifespan=lifespan)

# CORS is only needed if the browser calls the backend directly; through the
# Next.js /api rewrite it's same-origin. allow_credentials needs explicit origins.
app.add_middleware(
    CORSMiddleware,
    allow_origins=[settings.FRONTEND_URL],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

api = APIRouter(prefix="/api")
api.include_router(public.router)
api.include_router(auth.router)
api.include_router(admin.router)
app.include_router(api)
