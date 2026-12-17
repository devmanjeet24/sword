"""Create the first admin user.

Usage (from backend/):
    python -m scripts.create_admin admin@example.com 'S3cretPassw0rd'
    python -m scripts.create_admin admin@example.com 'pw' --superadmin
"""
import argparse
import sys

from sqlalchemy import select

from app import models  # noqa: F401
from app.core.security import hash_password
from app.db import Base, SessionLocal, engine
from app.models.user import User


def main() -> int:
    p = argparse.ArgumentParser(description="Create an admin user")
    p.add_argument("email")
    p.add_argument("password")
    p.add_argument("--superadmin", action="store_true", help="use role 'superadmin' instead of 'admin'")
    args = p.parse_args()

    Base.metadata.create_all(bind=engine)
    email = args.email.strip().lower()
    with SessionLocal() as db:
        if db.scalar(select(User).where(User.email == email)):
            print(f"User {email} already exists - nothing changed.")
            return 1
        role = "superadmin" if args.superadmin else "admin"
        db.add(User(email=email, hashed_password=hash_password(args.password), role=role))
        db.commit()
    print(f"Created {role}: {email}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
