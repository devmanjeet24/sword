"""Password hashing and login tokens (app/core/security.py)."""
from datetime import datetime, timedelta, timezone

import jwt
import pytest

from app.core.config import settings
from app.core.security import create_access_token, decode_access_token, hash_password, verify_password


class TestPasswords:
    def test_correct_password_verifies(self):
        assert verify_password("Correct-Horse-1", hash_password("Correct-Horse-1")) is True

    def test_wrong_password_fails(self):
        assert verify_password("wrong", hash_password("Correct-Horse-1")) is False

    def test_empty_password_fails_against_a_real_hash(self):
        assert verify_password("", hash_password("Correct-Horse-1")) is False

    def test_empty_password_can_be_hashed_but_only_matches_itself(self):
        h = hash_password("")
        assert verify_password("", h) is True
        assert verify_password("x", h) is False

    def test_hash_is_not_the_password_and_is_salted(self):
        a, b = hash_password("same-password-1"), hash_password("same-password-1")
        assert "same-password-1" not in a
        assert a != b  # random salt: two hashes of one password differ
        assert verify_password("same-password-1", a) and verify_password("same-password-1", b)

    def test_uses_argon2(self):
        assert hash_password("x" * 12).startswith("$argon2")

    def test_password_is_case_and_space_sensitive(self):
        h = hash_password("Secret-Pass-1")
        assert not verify_password("secret-pass-1", h)
        assert not verify_password("Secret-Pass-1 ", h)

    def test_unicode_password(self):
        h = hash_password("पासवर्ड-तलवार-1")
        assert verify_password("पासवर्ड-तलवार-1", h)


class TestTokens:
    def test_roundtrip_returns_the_user_id(self):
        assert decode_access_token(create_access_token(42)) == 42

    def test_token_contains_expiry_and_subject_only(self):
        payload = jwt.decode(create_access_token(7), settings.SECRET_KEY, algorithms=["HS256"])
        assert set(payload) == {"sub", "exp"}
        assert payload["sub"] == "7"

    def test_expiry_follows_settings(self):
        payload = jwt.decode(create_access_token(1), settings.SECRET_KEY, algorithms=["HS256"])
        expected = datetime.now(timezone.utc) + timedelta(minutes=settings.ACCESS_TOKEN_EXPIRE_MINUTES)
        assert abs(payload["exp"] - expected.timestamp()) < 5

    def test_expired_token_is_rejected(self, monkeypatch):
        monkeypatch.setattr(settings, "ACCESS_TOKEN_EXPIRE_MINUTES", -1)
        assert decode_access_token(create_access_token(1)) is None

    def test_tampered_payload_is_rejected(self):
        header, payload, sig = create_access_token(1).split(".")
        forged = jwt.encode({"sub": "2", "exp": datetime.now(timezone.utc) + timedelta(hours=1)}, "another-key-another-key-another-key", algorithm="HS256")
        assert decode_access_token(f"{header}.{forged.split('.')[1]}.{sig}") is None

    def test_tampered_signature_is_rejected(self):
        token = create_access_token(1)
        assert decode_access_token(token[:-3] + ("AAA" if not token.endswith("AAA") else "BBB")) is None

    def test_token_signed_with_another_secret_is_rejected(self):
        bad = jwt.encode({"sub": "1", "exp": datetime.now(timezone.utc) + timedelta(hours=1)}, "x" * 40, algorithm="HS256")
        assert decode_access_token(bad) is None

    def test_unsigned_alg_none_token_is_rejected(self):
        bad = jwt.encode({"sub": "1", "exp": datetime.now(timezone.utc) + timedelta(hours=1)}, None, algorithm="none")
        assert decode_access_token(bad) is None

    def test_other_algorithm_is_rejected(self):
        bad = jwt.encode({"sub": "1", "exp": datetime.now(timezone.utc) + timedelta(hours=1)}, settings.SECRET_KEY, algorithm="HS512")
        assert decode_access_token(bad) is None

    @pytest.mark.parametrize("garbage", ["", "abc", "a.b.c", "....", "Bearer x", " "])
    def test_garbage_is_rejected(self, garbage):
        assert decode_access_token(garbage) is None

    def test_token_without_subject_is_rejected(self):
        t = jwt.encode({"exp": datetime.now(timezone.utc) + timedelta(hours=1)}, settings.SECRET_KEY, algorithm="HS256")
        assert decode_access_token(t) is None

    def test_non_numeric_subject_is_rejected(self):
        t = jwt.encode({"sub": "admin", "exp": datetime.now(timezone.utc) + timedelta(hours=1)}, settings.SECRET_KEY, algorithm="HS256")
        assert decode_access_token(t) is None

    def test_token_without_expiry_is_accepted_but_documented(self):
        # PyJWT only checks "exp" if present. Our own tokens always carry one (see test above); this documents the behaviour.
        t = jwt.encode({"sub": "5"}, settings.SECRET_KEY, algorithm="HS256")
        assert decode_access_token(t) == 5
