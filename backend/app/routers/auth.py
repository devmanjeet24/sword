import time

from fastapi import APIRouter, Depends, HTTPException, Request, Response, status
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.config import settings
from app.core.deps import get_current_user
from app.core.security import create_access_token, hash_password, verify_password
from app.db import get_db
from app.models.user import User
from app.schemas.user import UserLogin, UserOut

router = APIRouter(prefix="/auth", tags=["auth"])

# Simple brute-force guard: max 8 failed logins per email+IP in 15 minutes (kept in memory).
_FAILS: dict[str, list[float]] = {}
_WINDOW, _MAX_FAILS = 15 * 60, 8


def _key(request: Request, email: str) -> str:
    # Not the client IP: behind Vercel + Render it is either the proxy's IP or a header the client can fake.
    return email


def _recent_fails(key: str) -> list[float]:
    now = time.time()
    _FAILS[key] = [t for t in _FAILS.get(key, []) if now - t < _WINDOW]
    return _FAILS[key]


@router.post("/login", response_model=UserOut)
def login(data: UserLogin, request: Request, response: Response, db: Session = Depends(get_db)):
    email = data.email.strip().lower()
    key = _key(request, email)
    if len(_recent_fails(key)) >= _MAX_FAILS:
        raise HTTPException(status.HTTP_429_TOO_MANY_REQUESTS, "Too many attempts. Please wait 15 minutes and try again.")
    user = db.scalar(select(User).where(User.email == email))
    if not user or not user.is_active or not verify_password(data.password, user.hashed_password):
        _FAILS[key].append(time.time())
        raise HTTPException(status.HTTP_401_UNAUTHORIZED, "Invalid email or password")
    response.set_cookie(
        key=settings.COOKIE_NAME,
        value=create_access_token(user.id),
        httponly=True,  # not readable from JavaScript
        samesite="lax",
        secure=settings.COOKIE_SECURE,
        max_age=settings.ACCESS_TOKEN_EXPIRE_MINUTES * 60,
        path="/",
    )
    return user


@router.post("/logout", status_code=204)
def logout(response: Response):
    response.delete_cookie(settings.COOKIE_NAME, path="/")


@router.get("/me", response_model=UserOut)
def me(user: User = Depends(get_current_user)):
    return user
