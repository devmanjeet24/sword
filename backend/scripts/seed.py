"""Create the first admin and the empty default rows. Safe to run more than once.

Usage (from backend/, after `alembic upgrade head`):
    python -m scripts.seed
Reads ADMIN_EMAIL and ADMIN_PASSWORD from backend/.env.
"""
import sys

from sqlalchemy import select

from app.core.config import settings
from app.core.security import hash_password
from app.db import SessionLocal
from app.models import AboutContent, ContactSettings, HomeSection, Policy, StoreSettings, User

HOME_SECTIONS = ["categories", "featured", "craft", "testimonials"]
ABOUT = {"about": "About Us", "our-story": "Our Story"}
POLICIES = {"terms": "Terms & Conditions", "refund-policy": "Refund Policy", "shipping-policy": "Shipping Policy", "privacy-policy": "Privacy Policy"}
OLD_POLICY_TITLES = {"terms": "Terms"}


def main() -> int:
    email = settings.ADMIN_EMAIL.strip().lower()
    password = settings.ADMIN_PASSWORD
    if not email or not password:
        print("ERROR: set ADMIN_EMAIL and ADMIN_PASSWORD in backend/.env first.")
        return 1
    if len(password) < 10:
        print("ERROR: ADMIN_PASSWORD must be at least 10 characters.")
        return 1

    with SessionLocal() as db:
        if db.scalar(select(User).where(User.email == email)):
            print(f"- Admin {email} already exists (left unchanged).")
        else:
            db.add(User(email=email, hashed_password=hash_password(password), role="superadmin"))
            print(f"- Created admin account: {email}")

        for model in (StoreSettings, ContactSettings):
            if db.get(model, 1) is None:
                db.add(model(id=1))
        for key in HOME_SECTIONS:
            if not db.scalar(select(HomeSection).where(HomeSection.key == key)):
                db.add(HomeSection(key=key))
        for slug, title in ABOUT.items():
            if not db.scalar(select(AboutContent).where(AboutContent.slug == slug)):
                db.add(AboutContent(slug=slug, title=title))
        for slug, title in POLICIES.items():
            row = db.scalar(select(Policy).where(Policy.slug == slug))
            if not row:
                db.add(Policy(slug=slug, title=title))
            elif row.title == OLD_POLICY_TITLES.get(slug):
                row.title = title  # still the old default name: update it (custom titles are left alone)
        db.commit()
    print("- Default empty settings, home sections, About pages and policies are in place.")
    print("Seed finished. You can now log in at /login.")
    return 0


if __name__ == "__main__":
    sys.exit(main())
