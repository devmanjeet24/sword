"""Phone / WhatsApp number helpers.

The admin types a number however they like ("98765 43210", "+91 98765-43210", "098765 43210").
We keep what they typed and work out the full international number when it is needed.
"""


def digits_only(value: str) -> str:
    return "".join(ch for ch in value if ch.isdigit())


def clean_country_code(value: str) -> str:
    """'+91' / ' 91 ' / '0091' -> '91'. Returns '' when it is not a valid 1-3 digit code."""
    d = digits_only(value).lstrip("0")
    return d if 1 <= len(d) <= 3 else ""


def full_number(raw: str, country_code: str = "91") -> str:
    """Digits of the full international number (no +), or '' when there is no number.

    - '+91 98765 43210' / '0091 98765 43210'  -> already international, used as is
    - '098765 43210' / '98765 43210' (10 digits after removing a leading 0) -> country code added
    - anything else (e.g. 919876543210) -> used as is
    """
    raw = (raw or "").strip()
    digits = digits_only(raw)
    if not digits:
        return ""
    international = raw.startswith("+") or raw.startswith("00")
    digits = digits.lstrip("0")
    if not international and len(digits) == 10:
        return f"{clean_country_code(country_code) or '91'}{digits}"
    return digits


def valid_length(raw: str) -> bool:
    """A usable number has 10 to 15 digits once spaces, +, dashes and leading zeros are removed."""
    return 10 <= len(digits_only(raw).lstrip("0")) <= 15
