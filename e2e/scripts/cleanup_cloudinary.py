"""Deletes every picture the tests uploaded (folder sword-e2e-test/ only). Run with the backend venv."""
import sys
from pathlib import Path

import cloudinary
import cloudinary.api
from dotenv import dotenv_values

PREFIX = "sword-e2e-test/"
v = dotenv_values(Path(__file__).resolve().parents[2] / "backend" / ".env")
if not v.get("CLOUDINARY_CLOUD_NAME"):
    print("no Cloudinary settings, nothing to clean")
    sys.exit(0)
cloudinary.config(cloud_name=v["CLOUDINARY_CLOUD_NAME"], api_key=v["CLOUDINARY_API_KEY"], api_secret=v["CLOUDINARY_API_SECRET"], secure=True)
total = 0
while True:
    r = cloudinary.api.delete_resources_by_prefix(PREFIX)
    n = len(r.get("deleted", {}))
    total += n
    if not n:
        break
for f in ("settings", "products", "banners", "categories", "home", "about", "testimonials", ""):
    try:
        cloudinary.api.delete_folder(PREFIX + f if f else PREFIX.rstrip("/"))
    except Exception:
        pass
print(f"cleaned {total} test picture(s) from Cloudinary")
