"""Clean rich-text HTML from the editor so saved content can never run scripts on the site."""
import re

import nh3

ALLOWED_TAGS = {
    "p", "br", "h2", "h3", "h4", "strong", "b", "em", "i", "u", "s", "ul", "ol", "li",
    "blockquote", "a", "hr",
}
ALLOWED_ATTRS = {"a": {"href", "target"}}


def clean_html(html: str) -> str:
    return nh3.clean(
        html or "",
        tags=ALLOWED_TAGS,
        attributes=ALLOWED_ATTRS,
        url_schemes={"http", "https", "mailto", "tel"},
        link_rel="noopener noreferrer",
    ).strip()


_TAGS = re.compile(r"<[^>]*>")
_CONTROL = re.compile(r"[\x00-\x08\x0b\x0c\x0e-\x1f\x7f]")


def clean_text(text: str, multiline: bool = False) -> str:
    """Plain text typed by a customer (name, address, note): no HTML tags, no control characters, no extra blanks."""
    text = _CONTROL.sub("", text or "")
    text = _TAGS.sub("", text).replace("<", "").replace(">", "")
    if multiline:
        lines = [" ".join(line.split()) for line in text.replace("\r\n", "\n").replace("\r", "\n").split("\n")]
        return "\n".join(lines).strip()
    return " ".join(text.split())
