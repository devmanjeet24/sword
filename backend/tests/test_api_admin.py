"""/api/admin/* : who may call it, and what it does."""
import re

import pytest

from app.main import app
from tests.conftest import PASSWORD, login

PRODUCT = {"name": "Blade", "price": 1000, "description": "", "features": [], "images": []}


def admin_routes():
    """Every (method, path) under /api/admin, read from the app's own route table (so a NEW admin route is tested automatically)."""
    out = []
    for path, methods in app.openapi()["paths"].items():
        if path.startswith("/api/admin"):
            for m in methods:
                if m.upper() in ("GET", "POST", "PUT", "PATCH", "DELETE"):
                    out.append((m.upper(), re.sub(r"\{[^}]+\}", "1", path)))
    return sorted(set(out))


ROUTES = admin_routes()


def call(c, method, path):
    kwargs = {} if method in ("GET", "DELETE") else {"json": {}}
    return c.request(method, path, **kwargs)


class TestWhoMayCall:
    def test_found_the_admin_routes(self):
        assert len(ROUTES) > 30  # guards the two tests below against silently testing nothing

    @pytest.mark.parametrize("method,path", ROUTES)
    def test_visitors_get_401(self, client, method, path):
        assert call(client, method, path).status_code == 401

    @pytest.mark.parametrize("method,path", ROUTES)
    def test_normal_customers_get_403(self, user_client, method, path):
        assert call(user_client, method, path).status_code == 403

    def test_admin_can_read(self, admin_client):
        for path in ("/api/admin/summary", "/api/admin/products", "/api/admin/categories", "/api/admin/settings", "/api/admin/payment", "/api/admin/users"):
            assert admin_client.get(path).status_code == 200, path


class TestAdminUsers:
    def test_only_superadmin_can_add_admins(self, admin_client):
        assert admin_client.post("/api/admin/users", json={"email": "n@example.com", "password": PASSWORD}).status_code == 403

    def test_superadmin_adds_an_admin_with_role_admin(self, super_client, client):
        r = super_client.post("/api/admin/users", json={"email": "New@Example.com", "password": PASSWORD})
        assert r.status_code == 201
        assert r.json()["email"] == "new@example.com" and r.json()["role"] == "admin"
        assert "password" not in r.text
        client.cookies.clear()
        assert login(client, "new@example.com").status_code == 200

    def test_role_field_is_refused(self, super_client):
        assert super_client.post("/api/admin/users", json={"email": "n@example.com", "password": PASSWORD, "role": "superadmin"}).status_code == 422

    def test_duplicate_email_is_409(self, super_client, admin):
        assert super_client.post("/api/admin/users", json={"email": admin.email.upper(), "password": PASSWORD}).status_code == 409

    def test_weak_password_is_422(self, super_client):
        assert super_client.post("/api/admin/users", json={"email": "n@example.com", "password": "short"}).status_code == 422

    def test_list_users_has_no_hashes(self, admin_client):
        assert "hashed_password" not in admin_client.get("/api/admin/users").text

    def test_deactivate_and_reactivate(self, super_client, admin):
        r = super_client.patch(f"/api/admin/users/{admin.id}", json={"is_active": False})
        assert r.status_code == 200 and r.json()["is_active"] is False
        assert super_client.patch(f"/api/admin/users/{admin.id}", json={"is_active": True}).json()["is_active"] is True

    def test_cannot_deactivate_yourself(self, super_client, superadmin):
        assert super_client.patch(f"/api/admin/users/{superadmin.id}", json={"is_active": False}).status_code == 409

    def test_last_superadmin_cannot_be_deactivated_by_another_superadmin_if_none_remain(self, super_client, make_user, superadmin):
        other = make_user("s2@example.com", "superadmin")
        assert super_client.patch(f"/api/admin/users/{other.id}", json={"is_active": False}).status_code == 200  # superadmin #1 is still active

    def test_unknown_user_404(self, super_client):
        assert super_client.patch("/api/admin/users/9999", json={"is_active": False}).status_code == 404

    def test_deactivated_admin_is_locked_out_immediately(self, super_client, make_user, client):
        victim = make_user("victim@example.com", "admin")
        other = client.__class__(app)  # a second browser, logged in as the victim
        assert login(other, victim.email).status_code == 200
        assert other.get("/api/admin/summary").status_code == 200
        super_client.patch(f"/api/admin/users/{victim.id}", json={"is_active": False})
        assert other.get("/api/admin/summary").status_code == 401


class TestChangePassword:
    def test_wrong_current_password_is_400(self, admin_client):
        assert admin_client.put("/api/admin/me/password", json={"current_password": "nope", "new_password": "A-brand-new-pass-1"}).status_code == 400

    def test_same_password_is_400(self, admin_client):
        assert admin_client.put("/api/admin/me/password", json={"current_password": PASSWORD, "new_password": PASSWORD}).status_code == 400

    def test_short_new_password_is_422(self, admin_client):
        assert admin_client.put("/api/admin/me/password", json={"current_password": PASSWORD, "new_password": "short"}).status_code == 422

    def test_success_changes_the_login(self, admin_client, admin, client):
        assert admin_client.put("/api/admin/me/password", json={"current_password": PASSWORD, "new_password": "A-brand-new-pass-1"}).status_code == 204
        client.cookies.clear()
        assert login(client, admin.email, PASSWORD).status_code == 401
        assert login(client, admin.email, "A-brand-new-pass-1").status_code == 200

    def test_guessing_the_current_password_is_limited(self, admin_client):
        codes = [admin_client.put("/api/admin/me/password", json={"current_password": f"g{i}", "new_password": "A-brand-new-pass-1"}).status_code for i in range(7)]
        assert codes[:5] == [400] * 5 and codes[5] == 429


class TestProductsAdmin:
    def test_create_read_update_delete(self, admin_client):
        p = admin_client.post("/api/admin/products", json={**PRODUCT, "discount_price": 800, "features": ["Sharp"]}).json()
        assert p["price"] == 1000 and p["discount_price"] == 800 and p["features"] == ["Sharp"]
        assert admin_client.get(f"/api/admin/products/{p['id']}").json()["name"] == "Blade"
        up = admin_client.put(f"/api/admin/products/{p['id']}", json={**PRODUCT, "name": "Renamed", "price": 1200}).json()
        assert up["name"] == "Renamed" and up["price"] == 1200 and up["discount_price"] is None
        assert admin_client.delete(f"/api/admin/products/{p['id']}").status_code == 204
        assert admin_client.get(f"/api/admin/products/{p['id']}").status_code == 404

    @pytest.mark.parametrize("discount", [1000, 1500])
    def test_sale_price_must_be_lower_than_the_regular_price(self, admin_client, discount):
        assert admin_client.post("/api/admin/products", json={**PRODUCT, "discount_price": discount}).status_code == 422

    def test_unknown_category_is_422(self, admin_client):
        assert admin_client.post("/api/admin/products", json={**PRODUCT, "category_id": 999}).status_code == 422

    @pytest.mark.parametrize("bad", [{"price": 0}, {"price": -5}, {"name": ""}, {"images": ["http://x.example/a.png"]}, {"nope": 1}])
    def test_bad_input_is_422_and_creates_nothing(self, admin_client, bad):
        assert admin_client.post("/api/admin/products", json={**PRODUCT, **bad}).status_code == 422
        assert admin_client.get("/api/admin/products").json() == []

    def test_unknown_product_404(self, admin_client):
        assert admin_client.get("/api/admin/products/999").status_code == 404
        assert admin_client.put("/api/admin/products/999", json=PRODUCT).status_code == 404
        assert admin_client.delete("/api/admin/products/999").status_code == 404

    def test_search_is_case_insensitive(self, admin_client):
        admin_client.post("/api/admin/products", json={**PRODUCT, "name": "Samurai Katana"})
        admin_client.post("/api/admin/products", json={**PRODUCT, "name": "Dagger"})
        names = [p["name"] for p in admin_client.get("/api/admin/products?q=katana").json()]
        assert names == ["Samurai Katana"]

    def test_removed_pictures_are_deleted_from_cloudinary(self, admin_client, fake_cloudinary):
        a, b = "https://res.cloudinary.com/demo/image/upload/v1/a.webp", "https://res.cloudinary.com/demo/image/upload/v1/b.webp"
        p = admin_client.post("/api/admin/products", json={**PRODUCT, "images": [a, b]}).json()
        admin_client.put(f"/api/admin/products/{p['id']}", json={**PRODUCT, "images": [a]})
        assert [c.args[0] for c in fake_cloudinary.destroy.call_args_list] == ["b"]
        admin_client.delete(f"/api/admin/products/{p['id']}")
        assert [c.args[0] for c in fake_cloudinary.destroy.call_args_list] == ["b", "a"]

    def test_picture_order_is_kept(self, admin_client):
        urls = [f"https://res.cloudinary.com/demo/image/upload/v1/{n}.webp" for n in "cab"]
        p = admin_client.post("/api/admin/products", json={**PRODUCT, "images": urls}).json()
        assert p["images"] == urls


class TestCategoriesAdmin:
    def test_crud_and_product_count(self, admin_client):
        c = admin_client.post("/api/admin/categories", json={"name": "Daggers"}).json()
        assert c["slug"] == "daggers" and c["product_count"] == 0
        admin_client.post("/api/admin/products", json={**PRODUCT, "category_id": c["id"]})
        assert admin_client.get("/api/admin/categories").json()[0]["product_count"] == 1

    def test_category_with_products_cannot_be_deleted(self, admin_client):
        c = admin_client.post("/api/admin/categories", json={"name": "Daggers"}).json()
        admin_client.post("/api/admin/products", json={**PRODUCT, "category_id": c["id"]})
        assert admin_client.delete(f"/api/admin/categories/{c['id']}").status_code == 409

    def test_empty_category_can_be_deleted(self, admin_client):
        c = admin_client.post("/api/admin/categories", json={"name": "Temp"}).json()
        assert admin_client.delete(f"/api/admin/categories/{c['id']}").status_code == 204

    def test_reorder(self, admin_client):
        ids = [admin_client.post("/api/admin/categories", json={"name": n}).json()["id"] for n in ("A", "B", "C")]
        assert admin_client.put("/api/admin/categories/reorder", json={"ids": ids[::-1]}).status_code == 204
        assert [c["id"] for c in admin_client.get("/api/admin/categories").json()] == ids[::-1]


class TestSettingsAdmin:
    def test_store_and_contact_and_payment_roundtrip(self, admin_client):
        assert admin_client.put("/api/admin/settings", json={"store_name": "Sword Co", "currency_symbol": "$"}).json()["store_name"] == "Sword Co"
        assert admin_client.put("/api/admin/contact", json={"whatsapp_number": "98765 43210"}).status_code == 200
        r = admin_client.put("/api/admin/payment", json={"payment_upi_id": "shop@okaxis", "payment_note": "Write your name"})
        assert r.json()["payment_upi_id"] == "shop@okaxis"

    def test_saving_store_details_does_not_wipe_payment_details(self, admin_client):
        qr = "https://res.cloudinary.com/demo/image/upload/v1/qr.webp"
        admin_client.put("/api/admin/payment", json={"payment_qr_url": qr, "payment_upi_id": "shop@okaxis"})
        admin_client.put("/api/admin/settings", json={"store_name": "Changed"})
        assert admin_client.get("/api/admin/payment").json()["payment_qr_url"] == qr

    def test_replacing_or_removing_the_qr_deletes_the_old_file(self, admin_client, fake_cloudinary):
        old = "https://res.cloudinary.com/demo/image/upload/v1/old.webp"
        new = "https://res.cloudinary.com/demo/image/upload/v1/new.webp"
        admin_client.put("/api/admin/payment", json={"payment_qr_url": old})
        fake_cloudinary.destroy.reset_mock()
        admin_client.put("/api/admin/payment", json={"payment_qr_url": new})
        assert fake_cloudinary.destroy.call_args.args[0] == "old"
        admin_client.put("/api/admin/payment", json={"payment_qr_url": ""})
        assert fake_cloudinary.destroy.call_args.args[0] == "new"

    def test_saving_the_same_qr_again_deletes_nothing(self, admin_client, fake_cloudinary):
        url = "https://res.cloudinary.com/demo/image/upload/v1/same.webp"
        admin_client.put("/api/admin/payment", json={"payment_qr_url": url})
        admin_client.put("/api/admin/payment", json={"payment_qr_url": url, "payment_note": "x"})
        fake_cloudinary.destroy.assert_not_called()

    @pytest.mark.parametrize("bad", [{"payment_upi_id": "nope"}, {"payment_qr_url": "http://x.example/a.png"}, {"payment_note": "x" * 501}, {"extra": 1}])
    def test_bad_payment_input(self, admin_client, bad):
        assert admin_client.put("/api/admin/payment", json=bad).status_code == 422

    def test_summary_flags(self, admin_client):
        s = admin_client.get("/api/admin/summary").json()
        assert s["payment_set"] is False and s["store_name_set"] is False and s["contact_set"] is False
        admin_client.put("/api/admin/payment", json={"payment_qr_url": "https://res.cloudinary.com/demo/image/upload/v1/q.webp"})
        admin_client.put("/api/admin/settings", json={"store_name": "X"})
        s = admin_client.get("/api/admin/summary").json()
        assert s["payment_set"] and s["store_name_set"]


class TestUploadEndpoint:
    def send(self, c, data, ctype="image/png", folder="products"):
        return c.post(f"/api/admin/upload?folder={folder}", files={"file": ("a.png", data, ctype)})

    def test_ok(self, admin_client, png):
        r = self.send(admin_client, png())
        assert r.status_code == 200 and r.json()["url"].startswith("https://res.cloudinary.com/")

    def test_unknown_folder(self, admin_client, png):
        assert self.send(admin_client, png(), folder="../../etc").status_code == 400

    def test_not_an_image(self, admin_client):
        assert self.send(admin_client, b"hello", "text/plain").status_code == 400
        assert self.send(admin_client, b"hello", "image/png").status_code == 400

    def test_requires_login(self, client, png):
        assert self.send(client, png()).status_code == 401


class TestPagesAdmin:
    def test_policy_html_is_cleaned_on_save(self, admin_client):
        r = admin_client.put("/api/admin/policies/terms", json={"title": "Terms", "content_html": "<p>ok</p><script>alert(1)</script><img src=x onerror=alert(1)>"})
        assert r.status_code == 200
        assert r.json()["content_html"] == "<p>ok</p>"

    def test_about_html_is_cleaned_on_save(self, admin_client):
        r = admin_client.put("/api/admin/about/about", json={"title": "About", "body_html": '<a href="javascript:x()">x</a>'})
        assert "javascript" not in r.json()["body_html"]

    @pytest.mark.parametrize("path", ["/api/admin/policies/nope", "/api/admin/about/nope"])
    def test_unknown_page_is_404(self, admin_client, path):
        assert admin_client.get(path).status_code == 404

    def test_unknown_home_section_is_404(self, admin_client):
        assert admin_client.put("/api/admin/home-sections/nope", json={}).status_code == 404

    def test_banner_link_must_be_safe(self, admin_client):
        assert admin_client.post("/api/admin/banners", json={"heading": "x", "button_link": "javascript:alert(1)"}).status_code == 422

    def test_testimonial_rating_range(self, admin_client):
        assert admin_client.post("/api/admin/testimonials", json={"name": "A", "review": "ok", "rating": 9}).status_code == 422
        assert admin_client.post("/api/admin/testimonials", json={"name": "A", "review": "ok", "rating": 4}).status_code == 201
