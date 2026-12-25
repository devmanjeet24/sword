"""Phone / WhatsApp number helpers (app/services/phone.py)."""
import pytest

from app.services.phone import clean_country_code, digits_only, full_number, valid_length


@pytest.mark.parametrize("raw,expected", [
    ("98765 43210", "919876543210"),
    ("098765 43210", "919876543210"),
    ("98765-43210", "919876543210"),
    ("(98765) 43210", "919876543210"),
    ("+91 98765 43210", "919876543210"),
    ("0091 98765 43210", "919876543210"),
    ("919876543210", "919876543210"),
    ("+1 415 555 0132", "14155550132"),
    ("", ""),
    ("   ", ""),
    ("abc", ""),
])
def test_full_number_with_default_country(raw, expected):
    assert full_number(raw) == expected


def test_full_number_uses_the_given_country_code():
    assert full_number("4155550132", "1") == "14155550132"
    assert full_number("4155550132", "+44") == "444155550132"


def test_invalid_country_code_falls_back_to_india():
    assert full_number("9876543210", "") == "919876543210"
    assert full_number("9876543210", "abcd") == "919876543210"


def test_none_is_treated_as_empty():
    assert full_number(None) == ""  # type: ignore[arg-type]


@pytest.mark.parametrize("raw,expected", [("+91", "91"), ("0091", "91"), (" 1 ", "1"), ("044", "44"), ("", ""), ("1234", ""), ("abc", ""), ("0", "")])
def test_clean_country_code(raw, expected):
    assert clean_country_code(raw) == expected


@pytest.mark.parametrize("raw,ok", [("9876543210", True), ("+91 98765 43210", True), ("12345", False), ("", False), ("9" * 15, True), ("9" * 16, False), ("0000000000", False)])
def test_valid_length(raw, ok):
    assert valid_length(raw) is ok


def test_digits_only():
    assert digits_only("+91 (98) 7-6") == "919876"
