import re

from sqlalchemy import select
from sqlalchemy.orm import Session


def slugify(text: str) -> str:
    s = re.sub(r"[^a-z0-9]+", "-", text.lower()).strip("-")
    return s[:100].strip("-") or "item"  # cutting at 100 can leave a "-" at the end: strip again


def unique_slug(db: Session, model, base: str, exclude_id: int | None = None) -> str:
    slug, n = base, 2
    while True:
        q = select(model.id).where(model.slug == slug)
        if exclude_id is not None:
            q = q.where(model.id != exclude_id)
        if db.scalar(q) is None:
            return slug
        slug = f"{base}-{n}"
        n += 1


def next_sort(db: Session, model) -> int:
    from sqlalchemy import func
    return (db.scalar(select(func.max(model.sort_order))) or 0) + 1
