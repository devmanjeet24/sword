"""Rich text from the editor is cleaned before it is saved (app/services/sanitize.py)."""
import pytest

from app.services.sanitize import clean_html


class TestDangerousHtmlIsRemoved:
    def test_script_tag_and_its_code_are_removed(self):
        out = clean_html("<p>Hi</p><script>alert(1)</script>")
        assert "script" not in out.lower() and "alert" not in out
        assert "<p>Hi</p>" in out

    def test_onerror_attribute_is_removed(self):
        out = clean_html('<img src=x onerror="alert(1)">')
        assert "onerror" not in out and "<img" not in out

    def test_onclick_and_other_event_handlers_are_removed(self):
        out = clean_html('<p onclick="x()" onmouseover="y()">t</p>')
        assert "onclick" not in out and "onmouseover" not in out and "t" in out

    @pytest.mark.parametrize("href", ["javascript:alert(1)", "JaVaScRiPt:alert(1)", " javascript:alert(1)", "data:text/html;base64,PHNjcmlwdD4=", "vbscript:x"])
    def test_dangerous_link_schemes_are_removed(self, href):
        out = clean_html(f'<a href="{href}">click</a>')
        assert "javascript" not in out.lower() and "data:" not in out and "vbscript" not in out
        assert "click" in out

    @pytest.mark.parametrize("tag", ["iframe", "object", "embed", "style", "form", "input", "svg", "math", "link", "meta", "base"])
    def test_dangerous_tags_are_removed(self, tag):
        out = clean_html(f"<{tag} src='https://evil.example'>x</{tag}>")
        assert f"<{tag}" not in out.lower()

    def test_style_attribute_is_removed(self):
        assert "style" not in clean_html('<p style="background:url(javascript:alert(1))">x</p>')

    def test_img_tags_are_not_allowed_at_all(self):
        assert "<img" not in clean_html('<img src="https://example.com/a.png">')


class TestSafeHtmlStays:
    @pytest.mark.parametrize("html", [
        "<p>Hello <strong>bold</strong> and <em>italic</em></p>",
        "<h2>Title</h2><h3>Sub</h3>",
        "<ul><li>one</li><li>two</li></ul>",
        "<ol><li>1</li></ol>",
        "<blockquote>quote</blockquote>",
        "<p>line<br>break</p>",
    ])
    def test_formatting_is_kept(self, html):
        assert clean_html(html).replace("<br />", "<br>") == html

    def test_https_link_is_kept_and_made_safe(self):
        out = clean_html('<a href="https://example.com">site</a>')
        assert 'href="https://example.com"' in out
        assert "noopener" in out and "noreferrer" in out

    def test_mailto_and_tel_links_are_kept(self):
        out = clean_html('<a href="mailto:a@b.com">m</a><a href="tel:+919876543210">t</a>')
        assert "mailto:a@b.com" in out and "tel:+919876543210" in out

    def test_plain_text_and_unicode_are_kept(self):
        assert clean_html("नमस्ते तलवार & friends") == "नमस्ते तलवार &amp; friends"

    def test_link_rel_is_forced_even_if_the_author_wrote_another(self):
        out = clean_html('<a href="https://x.com" rel="opener">x</a>')
        assert "opener" not in out.replace("noopener", "")


class TestEdgeCases:
    @pytest.mark.parametrize("value", ["", None, "   "])
    def test_empty_input_gives_empty_string(self, value):
        assert clean_html(value) == ""

    def test_result_is_trimmed(self):
        assert clean_html("  <p>x</p>  ") == "<p>x</p>"

    def test_broken_html_does_not_crash(self):
        assert clean_html("<p><b>unclosed <i>tags")  # returns something, no exception

    def test_is_idempotent(self):
        once = clean_html('<p>Hi <a href="https://x.com">x</a><script>1</script></p>')
        assert clean_html(once) == once
