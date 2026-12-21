import time

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import func, select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.core.deps import require_admin
from app.core.security import hash_password, verify_password
from app.db import get_db
from app.models.user import User
from app.schemas.user import AdminActiveIn, AdminCreate, PasswordChange, UserOut

# Every route in this router requires an admin - this is the real protection.
router = APIRouter(prefix="/admin", tags=["admin"], dependencies=[Depends(require_admin)])

# Guess limit for "current password" checks: 5 wrong tries per admin in 15 minutes (in memory).
_PW_FAILS: dict[int, list[float]] = {}


def require_superadmin(user: User = Depends(require_admin)) -> User:
    if user.role != "superadmin":
        raise HTTPException(403, "Only a super admin can add or change admins")
    return user


@router.get("/users", response_model=list[UserOut])
def list_users(db: Session = Depends(get_db)):
    return db.scalars(select(User).order_by(User.id)).all()


@router.post("/users", response_model=UserOut, status_code=201)
def create_admin(data: AdminCreate, db: Session = Depends(get_db), _: User = Depends(require_superadmin)):
    email = data.email.strip().lower()
    if db.scalar(select(User).where(User.email == email)):
        raise HTTPException(409, "An admin with this email already exists")
    user = User(email=email, hashed_password=hash_password(data.password), role="admin", is_active=True)
    db.add(user)
    try:
        db.commit()
    except IntegrityError:
        db.rollback()
        raise HTTPException(409, "An admin with this email already exists")
    return user


@router.patch("/users/{user_id}", response_model=UserOut)
def set_admin_active(user_id: int, data: AdminActiveIn, db: Session = Depends(get_db), me: User = Depends(require_superadmin)):
    user = db.get(User, user_id)
    if not user:
        raise HTTPException(404, "Admin not found")
    if not data.is_active:
        if user.id == me.id:
            raise HTTPException(409, "You cannot deactivate your own account")
        if user.role == "superadmin" and user.is_active:
            others = db.scalar(
                select(func.count(User.id)).where(User.role == "superadmin", User.is_active.is_(True), User.id != user.id)
            )
            if not others:
                raise HTTPException(409, "At least one active super admin is required")
    user.is_active = data.is_active
    db.commit()
    return user


@router.put("/me/password", status_code=204)
def change_my_password(data: PasswordChange, db: Session = Depends(get_db), me: User = Depends(require_admin)):
    now = time.time()
    fails = [t for t in _PW_FAILS.get(me.id, []) if now - t < 15 * 60]
    _PW_FAILS[me.id] = fails
    if len(fails) >= 5:
        raise HTTPException(429, "Too many wrong attempts. Please wait 15 minutes and try again.")
    if not verify_password(data.current_password, me.hashed_password):
        fails.append(now)
        raise HTTPException(400, "Current password is wrong")
    if data.new_password == data.current_password:
        raise HTTPException(400, "New password must be different from the current one")
    me.hashed_password = hash_password(data.new_password)
    _PW_FAILS.pop(me.id, None)
    db.commit()
