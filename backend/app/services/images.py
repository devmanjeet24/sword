"""Image upload: validate -> shrink/compress -> Cloudinary. Only the URL is stored in the DB."""
import io
import re

import cloudinary
import cloudinary.uploader
from fastapi import HTTPException, UploadFile
from PIL import Image, ImageOps, UnidentifiedImageError

from app.core.config import settings

ALLOWED_TYPES = {"image/jpeg", "image/png", "image/webp"}
TARGET_BYTES = 450 * 1024  # aim to stay under ~500 KB
Image.MAX_IMAGE_PIXELS = 25_000_000  # guards against "decompression bomb" files and keeps memory low on a 512 MB server


def _configure() -> None:
    if not settings.cloudinary_ready:
        raise HTTPException(
            503,
            "Image storage is not set up yet. Add the three CLOUDINARY_* values to backend/.env and restart the backend.",
        )
    cloudinary.config(
        cloud_name=settings.CLOUDINARY_CLOUD_NAME,
        api_key=settings.CLOUDINARY_API_KEY,
        api_secret=settings.CLOUDINARY_API_SECRET,
        secure=True,
    )


def _compress(raw: bytes) -> bytes:
    """Re-encode as WebP, max width MAX_IMAGE_WIDTH, lowering quality until it is small enough."""
    try:
        img = Image.open(io.BytesIO(raw))
        img.load()  # fully decode: rejects files that only pretend to be images
    except (UnidentifiedImageError, OSError, Image.DecompressionBombError):
        raise HTTPException(400, "That file is not a valid image.")
    img = ImageOps.exif_transpose(img)  # respect phone-camera rotation; metadata is dropped on save
    if img.width > settings.MAX_IMAGE_WIDTH:
        img = img.resize((settings.MAX_IMAGE_WIDTH, round(img.height * settings.MAX_IMAGE_WIDTH / img.width)), Image.LANCZOS)
    has_alpha = img.mode in ("RGBA", "LA", "P")
    img = img.convert("RGBA" if has_alpha else "RGB")
    out = b""
    for quality in (82, 72, 62, 52):
        buf = io.BytesIO()
        img.save(buf, format="WEBP", quality=quality, method=4)
        out = buf.getvalue()
        if len(out) <= TARGET_BYTES:
            break
    return out


def upload_image(file: UploadFile, folder: str = "") -> str:
    if file.content_type not in ALLOWED_TYPES:
        raise HTTPException(400, "Only JPG, PNG or WebP images are allowed.")
    limit = settings.MAX_UPLOAD_MB * 1024 * 1024
    raw = file.file.read(limit + 1)
    if len(raw) > limit:
        raise HTTPException(413, f"Image is too big. Maximum is {settings.MAX_UPLOAD_MB} MB.")
    if not raw:
        raise HTTPException(400, "The file is empty.")
    data = _compress(raw)
    _configure()
    try:
        result = cloudinary.uploader.upload(
            data,
            folder="/".join(p for p in (settings.CLOUDINARY_FOLDER, folder) if p),
            resource_type="image",
        )
    except Exception as exc:  # cloudinary raises plain exceptions (bad keys, network ...)
        raise HTTPException(502, f"Cloudinary rejected the upload: {exc}")
    return result["secure_url"]


_PUBLIC_ID = re.compile(r"/image/upload/(?:v\d+/)?(.+?)(?:\.[a-zA-Z0-9]+)?$")


def delete_image(url: str) -> None:
    """Best effort: free space on Cloudinary when an image is removed. Never raises."""
    try:
        if not url or "res.cloudinary.com" not in url or not settings.cloudinary_ready:
            return
        m = _PUBLIC_ID.search(url.split("?")[0])
        if m:
            _configure()
            cloudinary.uploader.destroy(m.group(1), resource_type="image", invalidate=True)
    except Exception:
        pass
