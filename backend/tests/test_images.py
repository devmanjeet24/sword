"""Image upload pipeline (app/services/images.py). Cloudinary is faked in conftest."""
import io

import pytest
from fastapi import HTTPException, UploadFile
from PIL import Image

from app.core.config import settings
from app.services import images
from tests.conftest import png_bytes


def upload_file(data: bytes, content_type="image/png", name="a.png") -> UploadFile:
    return UploadFile(file=io.BytesIO(data), filename=name, headers={"content-type": content_type})


class TestUpload:
    def test_good_png_is_stored_and_url_returned(self, fake_cloudinary):
        url = images.upload_image(upload_file(png_bytes()), "products")
        assert url.startswith("https://res.cloudinary.com/")
        kwargs = fake_cloudinary.upload.call_args.kwargs
        assert kwargs["folder"] == "unit-test/products"
        assert kwargs["resource_type"] == "image"

    def test_what_is_uploaded_is_a_webp(self, fake_cloudinary):
        images.upload_image(upload_file(png_bytes()), "x")
        sent = fake_cloudinary.upload.call_args.args[0]
        assert Image.open(io.BytesIO(sent)).format == "WEBP"

    def test_wide_pictures_are_shrunk_to_max_width(self, fake_cloudinary):
        images.upload_image(upload_file(png_bytes(3000, 1500)), "x")
        img = Image.open(io.BytesIO(fake_cloudinary.upload.call_args.args[0]))
        assert img.width == settings.MAX_IMAGE_WIDTH
        assert img.height == round(1500 * settings.MAX_IMAGE_WIDTH / 3000)

    def test_small_pictures_are_not_enlarged(self, fake_cloudinary):
        images.upload_image(upload_file(png_bytes(100, 50)), "x")
        assert Image.open(io.BytesIO(fake_cloudinary.upload.call_args.args[0])).size == (100, 50)

    def test_transparent_png_is_kept_transparent(self, fake_cloudinary):
        buf = io.BytesIO()
        Image.new("RGBA", (20, 20), (255, 0, 0, 0)).save(buf, format="PNG")
        images.upload_image(upload_file(buf.getvalue()), "x")
        assert Image.open(io.BytesIO(fake_cloudinary.upload.call_args.args[0])).mode == "RGBA"

    @pytest.mark.parametrize("ctype", ["text/html", "application/pdf", "image/gif", "image/svg+xml", ""])
    def test_only_jpg_png_webp(self, ctype):
        with pytest.raises(HTTPException) as e:
            images.upload_image(upload_file(png_bytes(), ctype), "x")
        assert e.value.status_code == 400

    def test_empty_file(self):
        with pytest.raises(HTTPException) as e:
            images.upload_image(upload_file(b""), "x")
        assert e.value.status_code == 400

    def test_file_pretending_to_be_an_image(self):
        with pytest.raises(HTTPException) as e:
            images.upload_image(upload_file(b"<script>alert(1)</script>"), "x")
        assert e.value.status_code == 400 and "not a valid image" in e.value.detail

    def test_too_big(self, monkeypatch):
        monkeypatch.setattr(settings, "MAX_UPLOAD_MB", 1)
        with pytest.raises(HTTPException) as e:
            images.upload_image(upload_file(b"0" * (1024 * 1024 + 1)), "x")
        assert e.value.status_code == 413

    def test_exactly_at_the_limit_is_not_rejected_for_size(self, monkeypatch):
        monkeypatch.setattr(settings, "MAX_UPLOAD_MB", 1)
        with pytest.raises(HTTPException) as e:
            images.upload_image(upload_file(b"0" * (1024 * 1024)), "x")
        assert e.value.status_code == 400  # fails later as "not a valid image", not as "too big"

    def test_storage_not_configured_gives_a_helpful_503(self, monkeypatch):
        monkeypatch.setattr(settings, "CLOUDINARY_CLOUD_NAME", "")
        with pytest.raises(HTTPException) as e:
            images.upload_image(upload_file(png_bytes()), "x")
        assert e.value.status_code == 503 and "CLOUDINARY" in e.value.detail

    def test_cloudinary_failure_becomes_502(self, fake_cloudinary):
        fake_cloudinary.upload.side_effect = RuntimeError("bad keys")
        with pytest.raises(HTTPException) as e:
            images.upload_image(upload_file(png_bytes()), "x")
        assert e.value.status_code == 502

    def test_decompression_bomb_is_refused(self, monkeypatch):
        monkeypatch.setattr(Image, "MAX_IMAGE_PIXELS", 100)
        with pytest.raises(HTTPException) as e:
            images.upload_image(upload_file(png_bytes(200, 200)), "x")
        assert e.value.status_code == 400

    def test_pixel_limit_is_set(self):
        assert images.Image.MAX_IMAGE_PIXELS == 25_000_000


class TestDelete:
    URL = "https://res.cloudinary.com/demo/image/upload/v1700000000/unit-test/products/abc123.webp"

    def test_public_id_is_taken_from_the_url(self, fake_cloudinary):
        images.delete_image(self.URL)
        assert fake_cloudinary.destroy.call_args.args[0] == "unit-test/products/abc123"

    def test_url_without_version(self, fake_cloudinary):
        images.delete_image("https://res.cloudinary.com/demo/image/upload/folder/pic.png")
        assert fake_cloudinary.destroy.call_args.args[0] == "folder/pic"

    def test_query_string_is_ignored(self, fake_cloudinary):
        images.delete_image(self.URL + "?x=1")
        assert fake_cloudinary.destroy.call_args.args[0] == "unit-test/products/abc123"

    @pytest.mark.parametrize("url", ["", "https://example.com/pic.png", "http://elsewhere/image/upload/a.png"])
    def test_foreign_or_empty_urls_are_never_sent_to_cloudinary(self, fake_cloudinary, url):
        images.delete_image(url)
        fake_cloudinary.destroy.assert_not_called()

    def test_never_raises(self, fake_cloudinary):
        fake_cloudinary.destroy.side_effect = RuntimeError("network down")
        images.delete_image(self.URL)  # must not raise

    def test_does_nothing_when_storage_is_not_configured(self, fake_cloudinary, monkeypatch):
        monkeypatch.setattr(settings, "CLOUDINARY_API_KEY", "")
        images.delete_image(self.URL)
        fake_cloudinary.destroy.assert_not_called()
