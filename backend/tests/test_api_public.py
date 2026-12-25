"""/api/public/* : what visitors can see. Hidden things must never leak."""
import pytest

IMG = "https://res.cloudinary.com/demo/image/upload/v1/{}.webp"


class TestSiteEndpoint:
    def test_empty_shop_still_answers_with_safe_defaults(self, client):
        r = client.get("/api/public/site")
        assert r.status_code == 200
        d = r.json()
        assert d["store"]["currency"] == "₹" and d["store"]["name"] == ""
        assert d["contact"]["whatsapp"] == "" and d["payment"]["qr_url"] == ""
        assert d["categories"] == [] and d["has_banners"] is False

    def test_responses_are_never_cached(self, client):
        assert client.get("/api/public/site").headers["cache-control"] == "no-store"
        assert client.get("/api/public/products").headers["cache-control"] == "no-store"

    def test_whatsapp_number_gets_country_code_and_phone_gets_plus(self, admin_client, client):
        admin_client.put("/api/admin/contact", json={"phone_number": "98765 43211", "whatsapp_number": "98765 43210", "default_country_code": "91"})
        c = client.get("/api/public/site").json()["contact"]
        assert c["whatsapp"] == "919876543210" and c["phone_tel"] == "+919876543211" and c["phone"] == "98765 43211"

    def test_payment_details_are_published(self, admin_client, client):
        admin_client.put("/api/admin/payment", json={"payment_qr_url": IMG.format("qr"), "payment_upi_id": "shop@okaxis", "payment_note": "Note"})
        p = client.get("/api/public/site").json()["payment"]
        assert p == {"qr_url": IMG.format("qr"), "upi_id": "shop@okaxis", "note": "Note"}

    def test_hidden_categories_are_not_in_the_menu(self, client, make_category):
        make_category("Visible")
        make_category("Secret", active=False)
        assert [c["name"] for c in client.get("/api/public/site").json()["categories"]] == ["Visible"]

    def test_pages_map_tells_which_pages_have_content(self, admin_client, client):
        admin_client.put("/api/admin/policies/terms", json={"title": "Terms", "content_html": "<p>x</p>"})
        pages = client.get("/api/public/site").json()["pages"]
        assert pages.get("terms") is True

    def test_no_secrets_or_internal_fields(self, admin_client, client):
        text = client.get("/api/public/site").text
        for word in ("hashed_password", "SECRET", "api_secret", "email_password"):
            assert word not in text


class TestProductsEndpoint:
    def test_hidden_products_are_not_listed(self, client, make_product):
        make_product("Shown")
        make_product("Hidden", active=False)
        assert [p["name"] for p in client.get("/api/public/products").json()] == ["Shown"]

    def test_products_of_hidden_categories_are_not_listed(self, client, make_category, make_product):
        secret = make_category("Secret", active=False)
        make_product("In secret", category=secret)
        make_product("No category")
        assert [p["name"] for p in client.get("/api/public/products").json()] == ["No category"]

    def test_hidden_product_page_is_404(self, client, make_product):
        make_product("Hidden", slug="hidden", active=False)
        assert client.get("/api/public/products/hidden").status_code == 404

    def test_product_in_hidden_category_page_is_404(self, client, make_category, make_product):
        make_product("P", slug="p", category=make_category("C", active=False))
        assert client.get("/api/public/products/p").status_code == 404

    def test_unknown_product_404(self, client):
        assert client.get("/api/public/products/nope").status_code == 404

    def test_filter_by_category(self, client, make_category, make_product):
        a, b = make_category("A"), make_category("B")
        make_product("In A", category=a)
        make_product("In B", category=b)
        assert [p["name"] for p in client.get("/api/public/products?category=a").json()] == ["In A"]
        assert client.get("/api/public/products?category=zzz").json() == []

    def test_sold_out_products_are_listed_but_marked(self, client, make_product):
        make_product("Gone", in_stock=False)
        assert client.get("/api/public/products").json()[0]["in_stock"] is False

    def test_related_products_exclude_itself_hidden_and_other_categories(self, client, make_category, make_product):
        c, other = make_category("C"), make_category("O")
        make_product("Main", slug="main", category=c)
        make_product("Sibling", category=c)
        make_product("Hidden sibling", category=c, active=False)
        make_product("Stranger", category=other)
        d = client.get("/api/public/products/main").json()
        assert [r["name"] for r in d["related"]] == ["Sibling"]

    def test_at_most_four_related(self, client, make_category, make_product):
        c = make_category("C")
        for i in range(7):
            make_product(f"P{i}", category=c)
        assert len(client.get("/api/public/products/p0").json()["related"]) == 4

    def test_images_come_in_order(self, client, make_product):
        make_product("P", images=[IMG.format("1"), IMG.format("2")])
        assert client.get("/api/public/products").json()[0]["images"] == [IMG.format("1"), IMG.format("2")]

    def test_product_json_does_not_expose_admin_fields(self, client, make_product):
        make_product("P")
        keys = set(client.get("/api/public/products").json()[0])
        assert "discount_price" not in keys and "is_active" not in keys and "updated_at" not in keys


class TestPrices:
    def get(self, client):
        return client.get("/api/public/products").json()[0]

    def test_regular_price_when_no_sale(self, client, make_product):
        p = self.get_after(client, make_product, price=1500)
        assert p["price"] == 1500 and p["original_price"] is None

    def test_sale_price_is_what_the_customer_pays(self, client, make_product):
        p = self.get_after(client, make_product, price=1500, discount=1200)
        assert p["price"] == 1200 and p["original_price"] == 1500

    @pytest.mark.parametrize("discount", [1500, 1800])
    def test_a_discount_that_is_not_lower_is_ignored(self, client, make_product, discount):
        p = self.get_after(client, make_product, price=1500, discount=discount)
        assert p["price"] == 1500 and p["original_price"] is None

    def test_prices_are_plain_numbers_with_decimals_kept(self, client, make_product):
        p = self.get_after(client, make_product, price=1499.5)
        assert isinstance(p["price"], float) and p["price"] == 1499.5

    def get_after(self, client, make_product, **kw):
        make_product("P", **kw)
        return self.get(client)


class TestHome:
    def test_inactive_banners_and_hidden_reviews_are_not_returned(self, admin_client, client):
        admin_client.post("/api/admin/banners", json={"heading": "Live", "is_active": True})
        admin_client.post("/api/admin/banners", json={"heading": "Off", "is_active": False})
        admin_client.post("/api/admin/testimonials", json={"name": "A", "review": "Shown", "is_visible": True})
        admin_client.post("/api/admin/testimonials", json={"name": "B", "review": "Hidden", "is_visible": False})
        d = client.get("/api/public/home").json()
        assert [b["heading"] for b in d["banners"]] == ["Live"]
        assert [t["review"] for t in d["testimonials"]] == ["Shown"]

    def test_featured_only_and_visible_only_and_max_eight(self, client, make_product):
        make_product("Feat", featured=True)
        make_product("Plain")
        make_product("Hidden feat", featured=True, active=False)
        assert [p["name"] for p in client.get("/api/public/home").json()["featured"]] == ["Feat"]
        for i in range(12):
            make_product(f"F{i}", featured=True)
        assert len(client.get("/api/public/home").json()["featured"]) == 8


class TestPages:
    def test_unknown_about_or_policy_returns_empty_not_error(self, client):
        assert client.get("/api/public/about/nope").json()["body_html"] == ""
        assert client.get("/api/public/policies/nope").json()["content_html"] == ""

    def test_policy_text_is_returned_after_admin_saves(self, admin_client, client):
        admin_client.put("/api/admin/policies/refund-policy", json={"title": "Refunds", "content_html": "<p>7 days</p>"})
        d = client.get("/api/public/policies/refund-policy").json()
        assert d["title"] == "Refunds" and d["content_html"] == "<p>7 days</p>"

    def test_category_endpoint(self, client, make_category):
        make_category("Shown")
        make_category("Off", active=False)
        assert client.get("/api/public/categories/shown").status_code == 200
        assert client.get("/api/public/categories/off").status_code == 404

    def test_public_cannot_write(self, client):
        for method, path in [("post", "/api/public/products"), ("put", "/api/public/site"), ("delete", "/api/public/products/x")]:
            assert getattr(client, method)(path).status_code in (404, 405)
