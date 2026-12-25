"""slugify / unique_slug (app/services/common.py) and what happens on duplicate names."""
import pytest

from app.models import Category, Product
from app.services.common import next_sort, slugify, unique_slug


class TestSlugify:
    @pytest.mark.parametrize("text,expected", [
        ("Samurai Katana", "samurai-katana"),
        ("  Hello,   World!!  ", "hello-world"),
        ("Dagger & Knives", "dagger-knives"),
        ("UPPER lower 123", "upper-lower-123"),
        ("a--b__c", "a-b-c"),
        ("---x---", "x"),
    ])
    def test_normal_text(self, text, expected):
        assert slugify(text) == expected

    @pytest.mark.parametrize("text", ["", "   ", "!!!", "तलवार", "😀"])
    def test_nothing_usable_falls_back_to_item(self, text):
        assert slugify(text) == "item"

    def test_accents_are_dropped_not_crashing(self):
        assert slugify("Café Épée") == "caf-p-e"

    def test_long_names_are_cut_to_100_characters(self):
        assert len(slugify("word " * 100)) <= 100

    def test_result_always_matches_the_slug_pattern_the_api_accepts(self):
        import re
        for text in ["Katana #1", "x" * 150, "A  B", "-a-", "Ünï"]:
            assert re.fullmatch(r"[a-z0-9]+(?:-[a-z0-9]+)*", slugify(text)), text

    def test_cut_never_leaves_a_trailing_hyphen(self):
        assert not slugify("a" * 99 + " b").endswith("-")


class TestUniqueSlug:
    def test_free_slug_is_returned_as_is(self, db):
        assert unique_slug(db, Product, "new-thing") == "new-thing"

    def test_taken_slug_gets_a_number(self, db, make_product):
        make_product("Blade", slug="blade")
        assert unique_slug(db, Product, "blade") == "blade-2"

    def test_numbers_keep_counting(self, db, make_product):
        make_product("A", slug="blade")
        make_product("B", slug="blade-2")
        make_product("C", slug="blade-3")
        assert unique_slug(db, Product, "blade") == "blade-4"

    def test_exclude_id_lets_an_item_keep_its_own_slug(self, db, make_product):
        p = make_product("Blade", slug="blade")
        assert unique_slug(db, Product, "blade", exclude_id=p.id) == "blade"

    def test_exclude_id_still_avoids_other_items(self, db, make_product):
        make_product("A", slug="blade")
        b = make_product("B", slug="other")
        assert unique_slug(db, Product, "blade", exclude_id=b.id) == "blade-2"

    def test_works_for_categories_too(self, db, make_category):
        make_category("Daggers", slug="daggers")
        assert unique_slug(db, Category, "daggers") == "daggers-2"

    def test_next_sort_starts_at_one_and_grows(self, db, make_category):
        assert next_sort(db, Category) == 1
        make_category("A", sort_order=5)
        assert next_sort(db, Category) == 6


class TestDuplicatesThroughTheApi:
    base = {"name": "Blade", "price": 100, "description": "", "features": [], "images": []}

    def test_same_name_twice_gets_two_different_slugs_and_keeps_both(self, admin_client):
        a = admin_client.post("/api/admin/products", json=self.base).json()
        b = admin_client.post("/api/admin/products", json=self.base).json()
        assert a["slug"] == "blade" and b["slug"] == "blade-2"
        assert a["id"] != b["id"]

    def test_asking_for_a_taken_slug_does_not_overwrite_the_first_product(self, admin_client):
        first = admin_client.post("/api/admin/products", json={**self.base, "name": "First", "slug": "katana"}).json()
        second = admin_client.post("/api/admin/products", json={**self.base, "name": "Second", "slug": "katana"}).json()
        assert second["slug"] == "katana-2"
        again = admin_client.get(f"/api/admin/products/{first['id']}").json()
        assert again["name"] == "First" and again["slug"] == "katana"

    def test_editing_a_product_keeps_its_own_slug(self, admin_client):
        p = admin_client.post("/api/admin/products", json={**self.base, "slug": "katana"}).json()
        r = admin_client.put(f"/api/admin/products/{p['id']}", json={**self.base, "name": "Renamed", "slug": "katana"})
        assert r.json()["slug"] == "katana"

    def test_renaming_without_a_slug_keeps_the_old_address(self, admin_client):
        p = admin_client.post("/api/admin/products", json=self.base).json()
        r = admin_client.put(f"/api/admin/products/{p['id']}", json={**self.base, "name": "Totally New Name"})
        assert r.json()["slug"] == "blade"
