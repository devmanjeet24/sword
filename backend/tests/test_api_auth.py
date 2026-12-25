"""/api/auth/* through the real FastAPI app (in-memory database)."""
import pytest

from tests.conftest import PASSWORD, login


class TestLogin:
    def test_success_returns_the_user_and_sets_a_safe_cookie(self, client, admin):
        r = login(client, admin.email)
        assert r.status_code == 200
        body = r.json()
        assert body["email"] == admin.email and body["role"] == "admin" and body["is_active"] is True
        cookie = r.headers["set-cookie"].lower()
        assert "access_token=" in cookie and "httponly" in cookie and "samesite=lax" in cookie and "path=/" in cookie

    def test_password_hash_is_never_returned(self, client, admin):
        text = login(client, admin.email).text
        assert "hashed_password" not in text and "argon2" not in text and PASSWORD not in text

    def test_wrong_password_and_unknown_email_give_the_same_answer(self, client, admin):
        a = login(client, admin.email, "wrong-password-1")
        b = login(client, "nobody@example.com", "wrong-password-1")
        assert a.status_code == b.status_code == 401
        assert a.json() == b.json() == {"detail": "Invalid email or password"}
        assert "set-cookie" not in a.headers

    def test_email_is_case_and_space_insensitive(self, client, admin):
        assert login(client, "  ADMIN@Example.COM ").status_code == 200

    def test_deactivated_user_cannot_log_in(self, client, make_user):
        make_user("off@example.com", "admin", active=False)
        assert login(client, "off@example.com").status_code == 401

    def test_normal_customers_can_log_in_but_only_get_role_user(self, client, normal_user):
        r = login(client, normal_user.email)
        assert r.status_code == 200 and r.json()["role"] == "user"

    def test_role_sent_by_the_client_is_ignored(self, client, normal_user):
        r = client.post("/api/auth/login", json={"email": normal_user.email, "password": PASSWORD, "role": "superadmin"})
        assert r.status_code == 200 and r.json()["role"] == "user"
        assert client.get("/api/admin/users").status_code == 403

    @pytest.mark.parametrize("body", [{}, {"email": "a@b.co"}, {"password": "x"}, {"email": 1, "password": 2}])
    def test_missing_fields_are_422(self, client, body):
        assert client.post("/api/auth/login", json=body).status_code == 422

    def test_sql_injection_text_is_just_a_wrong_password(self, client, admin):
        assert login(client, "' OR 1=1 --", "' OR '1'='1").status_code == 401
        assert login(client, admin.email, "' OR '1'='1").status_code == 401


class TestRateLimit:
    def test_blocks_after_eight_wrong_passwords_even_for_the_right_one(self, client, admin):
        codes = [login(client, admin.email, f"wrong-{i}").status_code for i in range(8)]
        assert codes == [401] * 8
        assert login(client, admin.email, "wrong-9").status_code == 429
        assert login(client, admin.email).status_code == 429  # correct password is also refused while blocked

    def test_one_persons_guesses_do_not_lock_another_account(self, client, admin, normal_user):
        for i in range(10):
            login(client, admin.email, f"wrong-{i}")
        assert login(client, normal_user.email).status_code == 200

    def test_seven_failures_then_success_is_still_allowed(self, client, admin):
        for i in range(7):
            login(client, admin.email, f"wrong-{i}")
        assert login(client, admin.email).status_code == 200

    def test_lock_applies_to_unknown_emails_too(self, client):
        codes = [login(client, "ghost@example.com", f"x{i}").status_code for i in range(10)]
        assert 429 in codes


class TestSessionAndLogout:
    def test_me_without_login_is_401(self, client):
        assert client.get("/api/auth/me").status_code == 401

    def test_me_after_login(self, admin_client, admin):
        r = admin_client.get("/api/auth/me")
        assert r.status_code == 200 and r.json()["email"] == admin.email

    def test_logout_clears_the_cookie_and_closes_the_session(self, admin_client):
        r = admin_client.post("/api/auth/logout")
        assert r.status_code == 204
        assert "access_token=" in r.headers["set-cookie"] and ("max-age=0" in r.headers["set-cookie"].lower() or "expires" in r.headers["set-cookie"].lower())
        assert admin_client.get("/api/auth/me").status_code == 401
        assert admin_client.get("/api/admin/users").status_code == 401

    def test_logout_without_login_is_fine(self, client):
        assert client.post("/api/auth/logout").status_code == 204

    def test_forged_cookie_is_rejected(self, client):
        client.cookies.set("access_token", "forged.token.value")
        assert client.get("/api/auth/me").status_code == 401

    def test_there_is_no_public_sign_up(self, client):
        for path in ("/api/auth/register", "/api/auth/signup", "/api/users"):
            assert client.post(path, json={"email": "x@y.co", "password": "long-enough-1", "role": "superadmin"}).status_code in (404, 405)
