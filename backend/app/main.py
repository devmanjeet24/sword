"""FastAPI entrypoint. Run from backend/:  uvicorn app.main:app --reload"""
from fastapi import APIRouter, FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app import models  # noqa: F401  (registers tables)
from app.core.config import settings
from app.routers import admin, admin_content, admin_orders, auth, public

# Tables are created by migrations:  alembic upgrade head   (see README)
# The interactive API docs would list every admin endpoint to anyone, so they are switched off.
app = FastAPI(title="Sword API", docs_url=None, redoc_url=None, openapi_url=None)

# CORS is only needed if the browser calls the backend directly; through the
# Next.js /api rewrite it's same-origin. allow_credentials needs explicit origins.
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

api = APIRouter(prefix="/api")
api.include_router(public.router)
api.include_router(auth.router)
api.include_router(admin.router)
api.include_router(admin_content.router)
api.include_router(admin_orders.router)
app.include_router(api)
