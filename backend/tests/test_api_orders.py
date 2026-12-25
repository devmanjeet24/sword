"""Orders: public create endpoint (server-side pricing, validation, rate limit) and the admin order API."""
import pytest

from app.models import Order

GOOD = {"customer_name": "Asha Verma", "phone": "9876543210", "address": "12 MG Road, Pune, 411001", "note": ""}


def body(items, **over):
    return {**GOOD, "items": items, **over}


@pytest.fixture()
def shop(make_category, make_product):
    cat = make_category("Katana")
    return {
        "cat": cat,
        "a": make_product("Blade A", price=1000, category=cat),
        "sale": make_product("Blade B", price=2000, discount=1500, category=cat),
    }


class TestPlaceOrder:
    def test_total_comes_from_the_database_price(self, client, shop):
        r = client.post("/api/public/orders", json=body([{"product_id": shop["a"].id, "qty": 2}, {"product_id": shop["sale"].id, "qty": 1}]))
        assert r.status_code == 201
        assert r.json()["total"] == 3500  # 2*1000 + sale price 1500
        assert r.json()["order_number"].startswith("ORD-") and r.json()["order_number"].endswith("-0001")

    def test_client_sent_prices_are_rejected_not_trusted(self, client, shop):
        item = {"product_id": shop["a"].id, "qty": 1, "price": 1, "unit_price": 1}
        assert client.post("/api/public/orders", json=body([item])).status_code == 422
        assert client.post("/api/public/orders", json=body([{"product_id": shop["a"].id, "qty": 1}], total=1)).status_code == 422

    def test_snapshot_is_stored_and_survives_price_change(self, client, db, shop):
        client.post("/api/public/orders", json=body([{"product_id": shop["a"].id, "qty": 3}]))
        shop["a"].price = 5
        db.commit()
        o = db.query(Order).one()
        assert o.items == [{"product_id": shop["a"].id, "name": "Blade A", "unit_price": 1000.0, "qty": 3, "line_total": 3000.0}]
        assert float(o.total) == 3000 and o.status == "new"

    def test_numbers_are_sequential_and_unique(self, client, shop):
        nums = [client.post("/api/public/orders", json=body([{"product_id": shop["a"].id, "qty": 1}], phone=f"98765432{i:02d}")).json()["order_number"] for i in range(3)]
        assert [n[-4:] for n in nums] == ["0001", "0002", "0003"] and len(set(nums)) == 3

    def test_same_product_twice_is_merged(self, client, db, shop):
        client.post("/api/public/orders", json=body([{"product_id": shop["a"].id, "qty": 2}, {"product_id": shop["a"].id, "qty": 3}]))
        assert db.query(Order).one().items[0]["qty"] == 5

    def test_merged_quantity_over_max_rejected(self, client, shop):
        r = client.post("/api/public/orders", json=body([{"product_id": shop["a"].id, "qty": 6}, {"product_id": shop["a"].id, "qty": 6}]))
        assert r.status_code == 422

    @pytest.mark.parametrize("qty", [0, -1, 11, 1000])
    def test_bad_qty(self, client, shop, qty):
        assert client.post("/api/public/orders", json=body([{"product_id": shop["a"].id, "qty": qty}])).status_code == 422

    def test_empty_cart(self, client):
        assert client.post("/api/public/orders", json=body([])).status_code == 422

    def test_unknown_product(self, client):
        r = client.post("/api/public/orders", json=body([{"product_id": 9999, "qty": 1}]))
        assert r.status_code == 422 and "no longer available" in r.json()["detail"]

    def test_hidden_product(self, client, make_product):
        p = make_product("Secret", active=False)
        assert client.post("/api/public/orders", json=body([{"product_id": p.id, "qty": 1}])).status_code == 422

    def test_product_in_hidden_category(self, client, make_category, make_product):
        p = make_product("Gone", category=make_category("Hidden", active=False))
        assert client.post("/api/public/orders", json=body([{"product_id": p.id, "qty": 1}])).status_code == 422

    def test_sold_out_product(self, client, make_product):
        p = make_product("Sold", in_stock=False)
        r = client.post("/api/public/orders", json=body([{"product_id": p.id, "qty": 1}]))
        assert r.status_code == 422 and "out of stock" in r.json()["detail"]

    def test_nothing_saved_when_rejected(self, client, db, shop, make_product):
        sold = make_product("Sold", in_stock=False)
        client.post("/api/public/orders", json=body([{"product_id": shop["a"].id, "qty": 1}, {"product_id": sold.id, "qty": 1}]))
        assert db.query(Order).count() == 0

    @pytest.mark.parametrize("field,value", [
        ("customer_name", "A"), ("customer_name", ""), ("customer_name", "x" * 121),
        ("phone", "123"), ("phone", "abcdefghij"), ("phone", ""),
        ("address", "short"), ("address", "x" * 601), ("note", "x" * 501),
    ])
    def test_field_validation(self, client, shop, field, value):
        r = client.post("/api/public/orders", json=body([{"product_id": shop["a"].id, "qty": 1}], **{field: value}))
        assert r.status_code == 422

    def test_text_is_sanitized(self, client, db, shop):
        r = client.post("/api/public/orders", json=body(
            [{"product_id": shop["a"].id, "qty": 1}],
            customer_name="<b>Asha</b>  <script>alert(1)</script>Verma", note="<img src=x onerror=alert(1)>please  ring\x00 bell",
            address="12 MG Road,\n\n  Pune <i>411001</i>"))
        assert r.status_code == 201
        o = db.query(Order).one()
        assert "<" not in o.customer_name + o.note + o.address and o.customer_name.startswith("Asha")
        assert "\x00" not in o.note and "ring bell" in o.note

    def test_tags_only_name_is_rejected(self, client, shop):
        assert client.post("/api/public/orders", json=body([{"product_id": shop["a"].id, "qty": 1}], customer_name="<b></b><i></i>")).status_code == 422

    def test_unknown_field_rejected(self, client, shop):
        assert client.post("/api/public/orders", json=body([{"product_id": shop["a"].id, "qty": 1}], status="paid")).status_code == 422

    def test_no_login_needed_and_status_always_new(self, client, db, shop):
        client.post("/api/public/orders", json=body([{"product_id": shop["a"].id, "qty": 1}]))
        assert db.query(Order).one().status == "new"


class TestRateLimit:
    def test_eleventh_order_from_one_ip_is_blocked(self, client, shop):
        codes = [client.post("/api/public/orders", json=body([{"product_id": shop["a"].id, "qty": 1}], phone=f"98000000{i:02d}")).status_code for i in range(11)]
        assert codes[:10] == [201] * 10 and codes[10] == 429

    def test_same_phone_limited_to_five(self, client, shop):
        codes = [client.post("/api/public/orders", json=body([{"product_id": shop["a"].id, "qty": 1}])).status_code for _ in range(6)]
        assert codes == [201] * 5 + [429]

    def test_rejected_orders_also_count(self, client):
        for i in range(10):
            client.post("/api/public/orders", json=body([{"product_id": 9999, "qty": 1}], phone=f"98111111{i:02d}"))
        assert client.post("/api/public/orders", json=body([{"product_id": 9999, "qty": 1}], phone="9822222222")).status_code == 429


class TestAdminOrders:
    @pytest.fixture()
    def orders(self, client, shop):
        for i, name in enumerate(["Asha Verma", "Ravi Kumar", "Meera Shah"]):
            r = client.post("/api/public/orders", json=body([{"product_id": shop["a"].id, "qty": i + 1}], customer_name=name, phone=f"98765000{i:02d}"))
            assert r.status_code == 201

    PATHS = [("get", "/api/admin/orders"), ("get", "/api/admin/orders/1"), ("patch", "/api/admin/orders/1/status")]

    @pytest.mark.parametrize("method,path", PATHS)
    def test_401_without_login(self, client, orders, method, path):
        client.cookies.clear()
        assert getattr(client, method)(path, **({"json": {"status": "paid"}} if method == "patch" else {})).status_code == 401

    @pytest.mark.parametrize("method,path", PATHS)
    def test_403_for_normal_user(self, user_client, orders, method, path):
        assert getattr(user_client, method)(path, **({"json": {"status": "paid"}} if method == "patch" else {})).status_code == 403

    def test_list_newest_first_with_phone_links(self, admin_client, orders):
        d = admin_client.get("/api/admin/orders").json()
        assert d["total"] == 3 and [o["customer_name"] for o in d["items"]] == ["Meera Shah", "Ravi Kumar", "Asha Verma"]
        assert d["items"][0]["phone_tel"] == "+919876500002" and d["items"][0]["phone_whatsapp"] == "919876500002"

    def test_search_number_name_phone(self, admin_client, orders):
        num = admin_client.get("/api/admin/orders").json()["items"][0]["order_number"]
        for q, who in [(num, "Meera Shah"), ("ravi", "Ravi Kumar"), ("9876500000", "Asha Verma")]:
            names = [o["customer_name"] for o in admin_client.get("/api/admin/orders", params={"q": q}).json()["items"]]
            assert names == [who]
        assert admin_client.get("/api/admin/orders", params={"q": "nobody"}).json()["total"] == 0

    def test_status_filter_and_validation(self, admin_client, orders):
        first = admin_client.get("/api/admin/orders").json()["items"][0]["id"]
        assert admin_client.patch(f"/api/admin/orders/{first}/status", json={"status": "shipped"}).status_code == 200
        assert [o["id"] for o in admin_client.get("/api/admin/orders", params={"status": "shipped"}).json()["items"]] == [first]
        assert admin_client.get("/api/admin/orders", params={"status": "new"}).json()["total"] == 2
        assert admin_client.get("/api/admin/orders", params={"status": "bogus"}).status_code == 422

    def test_pagination(self, admin_client, orders):
        d = admin_client.get("/api/admin/orders", params={"page_size": 2, "page": 2}).json()
        assert d["pages"] == 2 and len(d["items"]) == 1 and d["total"] == 3
        assert admin_client.get("/api/admin/orders", params={"page": 0}).status_code == 422
        assert admin_client.get("/api/admin/orders", params={"page_size": 101}).status_code == 422

    def test_detail_and_missing(self, admin_client, orders):
        o = admin_client.get("/api/admin/orders/1").json()
        assert o["items"][0]["name"] == "Blade A" and o["address"]
        assert admin_client.get("/api/admin/orders/999").status_code == 404

    @pytest.mark.parametrize("bad", ["done", "", "NEW", "Paid", None, 5])
    def test_status_must_be_valid(self, admin_client, orders, bad):
        assert admin_client.patch("/api/admin/orders/1/status", json={"status": bad}).status_code == 422

    @pytest.mark.parametrize("status", ["new", "paid", "shipped", "delivered", "cancelled"])
    def test_every_status_can_be_set(self, admin_client, orders, status):
        r = admin_client.patch("/api/admin/orders/1/status", json={"status": status})
        assert r.status_code == 200 and r.json()["status"] == status

    def test_status_patch_cannot_change_other_fields(self, admin_client, orders):
        assert admin_client.patch("/api/admin/orders/1/status", json={"status": "paid", "total": 1}).status_code == 422

    def test_status_missing_order(self, admin_client):
        assert admin_client.patch("/api/admin/orders/5/status", json={"status": "paid"}).status_code == 404

    def test_dashboard_counts_new_orders(self, admin_client, orders):
        assert admin_client.get("/api/admin/summary").json()["new_orders"] == 3
        admin_client.patch("/api/admin/orders/1/status", json={"status": "paid"})
        assert admin_client.get("/api/admin/summary").json()["new_orders"] == 2
