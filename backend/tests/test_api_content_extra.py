"""More admin content routes: banners, testimonials, home sections, ordering."""
import pytest

IMG = "https://res.cloudinary.com/demo/image/upload/v1/{}.webp"


class TestBanners:
    def test_create_update_reorder_delete(self, admin_client, fake_cloudinary):
        a = admin_client.post("/api/admin/banners", json={"heading": "A", "image_url": IMG.format("a")}).json()
        b = admin_client.post("/api/admin/banners", json={"heading": "B"}).json()
        assert [x["heading"] for x in admin_client.get("/api/admin/banners").json()] == ["A", "B"]
        assert admin_client.put("/api/admin/banners/reorder", json={"ids": [b["id"], a["id"]]}).status_code == 204
        assert [x["heading"] for x in admin_client.get("/api/admin/banners").json()] == ["B", "A"]
        up = admin_client.put(f"/api/admin/banners/{a['id']}", json={"heading": "A2", "image_url": IMG.format("a2")}).json()
        assert up["heading"] == "A2"
        assert fake_cloudinary.destroy.call_args.args[0] == "a"  # old picture removed
        assert admin_client.delete(f"/api/admin/banners/{a['id']}").status_code == 204
        assert [x["heading"] for x in admin_client.get("/api/admin/banners").json()] == ["B"]

    def test_unknown_banner_404(self, admin_client):
        assert admin_client.put("/api/admin/banners/99", json={"heading": "x"}).status_code == 404
        assert admin_client.delete("/api/admin/banners/99").status_code == 404


class TestTestimonials:
    def test_crud_and_order(self, admin_client):
        a = admin_client.post("/api/admin/testimonials", json={"name": "A", "review": "one"}).json()
        b = admin_client.post("/api/admin/testimonials", json={"name": "B", "review": "two"}).json()
        admin_client.put("/api/admin/testimonials/reorder", json={"ids": [b["id"], a["id"]]})
        assert [t["name"] for t in admin_client.get("/api/admin/testimonials").json()] == ["B", "A"]
        r = admin_client.put(f"/api/admin/testimonials/{a['id']}", json={"name": "A", "review": "edited", "is_visible": False})
        assert r.json()["review"] == "edited" and r.json()["is_visible"] is False
        assert admin_client.delete(f"/api/admin/testimonials/{b['id']}").status_code == 204
        assert admin_client.delete(f"/api/admin/testimonials/{b['id']}").status_code == 404


class TestHomeSections:
    def test_sections_exist_after_seed_and_update(self, admin_client, db):
        from app.models import HomeSection
        db.add(HomeSection(key="featured"))
        db.commit()
        keys = [s["key"] for s in admin_client.get("/api/admin/home-sections").json()]
        assert "featured" in keys
        r = admin_client.put("/api/admin/home-sections/featured", json={"title": "Best sellers", "is_visible": False})
        assert r.json()["title"] == "Best sellers" and r.json()["is_visible"] is False

    def test_section_link_must_be_safe(self, admin_client, db):
        from app.models import HomeSection
        db.add(HomeSection(key="craft"))
        db.commit()
        assert admin_client.put("/api/admin/home-sections/craft", json={"button_link": "javascript:alert(1)"}).status_code == 422


class TestSortOrder:
    def test_new_items_go_to_the_end(self, admin_client):
        ids = [admin_client.post("/api/admin/categories", json={"name": n}).json()["id"] for n in ("X", "Y", "Z")]
        assert [c["id"] for c in admin_client.get("/api/admin/categories").json()] == ids

    def test_reorder_ignores_unknown_ids(self, admin_client):
        a = admin_client.post("/api/admin/categories", json={"name": "A"}).json()["id"]
        assert admin_client.put("/api/admin/categories/reorder", json={"ids": [999, a]}).status_code == 204

    def test_category_update_keeps_slug_unless_changed(self, admin_client):
        c = admin_client.post("/api/admin/categories", json={"name": "Daggers"}).json()
        r = admin_client.put(f"/api/admin/categories/{c['id']}", json={"name": "Knives & Daggers"}).json()
        assert r["name"] == "Knives & Daggers" and r["slug"] == "daggers"
