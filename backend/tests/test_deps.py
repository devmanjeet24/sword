"""get_current_user / require_admin (app/core/deps.py), called directly with fake requests."""
import pytest
from fastapi import HTTPException
from starlette.requests import Request

from app.core.config import settings
from app.core.deps import get_current_user, require_admin
from app.core.security import create_access_token


def request_with(cookie: str | None) -> Request:
    headers = [(b"cookie", f"{settings.COOKIE_NAME}={cookie}".encode())] if cookie is not None else []
    return Request({"type": "http", "headers": headers, "method": "GET", "path": "/"})


class TestGetCurrentUser:
    def test_no_cookie_is_401(self, db):
        with pytest.raises(HTTPException) as e:
            get_current_user(request_with(None), db)
        assert e.value.status_code == 401

    def test_empty_cookie_is_401(self, db):
        with pytest.raises(HTTPException) as e:
            get_current_user(request_with(""), db)
        assert e.value.status_code == 401

    def test_garbage_token_is_401(self, db):
        with pytest.raises(HTTPException) as e:
            get_current_user(request_with("not-a-token"), db)
        assert e.value.status_code == 401

    def test_valid_token_returns_the_user(self, db, normal_user):
        assert get_current_user(request_with(create_access_token(normal_user.id)), db).id == normal_user.id

    def test_token_of_a_deleted_user_is_401(self, db, normal_user):
        token = create_access_token(normal_user.id)
        db.delete(normal_user)
        db.commit()
        with pytest.raises(HTTPException) as e:
            get_current_user(request_with(token), db)
        assert e.value.status_code == 401

    def test_deactivated_user_is_401_even_with_a_valid_token(self, db, make_user):
        u = make_user("gone@example.com", "admin", active=False)
        with pytest.raises(HTTPException) as e:
            get_current_user(request_with(create_access_token(u.id)), db)
        assert e.value.status_code == 401

    def test_user_deactivated_after_login_is_locked_out_at_once(self, db, admin):
        token = create_access_token(admin.id)
        assert get_current_user(request_with(token), db).id == admin.id
        admin.is_active = False
        db.commit()
        with pytest.raises(HTTPException):
            get_current_user(request_with(token), db)


class TestRequireAdmin:
    def test_normal_user_is_403(self, normal_user):
        with pytest.raises(HTTPException) as e:
            require_admin(normal_user)
        assert e.value.status_code == 403

    def test_admin_passes(self, admin):
        assert require_admin(admin) is admin

    def test_superadmin_passes(self, superadmin):
        assert require_admin(superadmin) is superadmin

    @pytest.mark.parametrize("role", ["", "ADMIN", "Admin", "root", "moderator", "superadmin "])
    def test_unknown_or_oddly_spelled_roles_are_403(self, make_user, role):
        with pytest.raises(HTTPException) as e:
            require_admin(make_user(f"x{abs(hash(role))}@example.com", role))
        assert e.value.status_code == 403

    def test_role_comes_from_the_database_not_the_token(self, db, admin):
        token = create_access_token(admin.id)  # token never contains a role
        admin.role = "user"  # demoted after the token was issued
        db.commit()
        user = get_current_user(request_with(token), db)
        with pytest.raises(HTTPException):
            require_admin(user)
