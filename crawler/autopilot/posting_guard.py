"""Deterministic job-posting integrity guard (adapted from ai-job-search/tools/posting_guard.py).

Strips hidden HTML, invisible Unicode / tag characters, and detects prompt-injection attempts
before any scraped JD text is passed into an LLM.
"""

from __future__ import annotations

import html
import re
import unicodedata
from typing import Any, Dict, List
from bs4 import BeautifulSoup

ZERO_WIDTH_RE = re.compile(r"[\u200B-\u200F\u202A-\u202E\u2060-\u2064\u2066-\u2069\uFEFF\u00AD]")
TAG_CHAR_RE = re.compile(r"[\U000E0000-\U000E007F]+")

HIDDEN_STYLE_PATTERNS = [
    re.compile(r"display\s*:\s*none", re.I),
    re.compile(r"visibility\s*:\s*hidden", re.I),
    re.compile(r"opacity\s*:\s*0(?:\.0+)?\b", re.I),
    re.compile(r"font-size\s*:\s*0(?:px|pt|em|rem|%)?\b", re.I),
    re.compile(r"color\s*:\s*transparent", re.I),
]

INJECTION_PATTERNS = [
    re.compile(r"ignore\s+(all\s+)?(previous|prior|above)\s+instructions", re.I),
    re.compile(r"disregard\s+(all\s+)?(previous|prior)\s+instructions", re.I),
    re.compile(r"you\s+are\s+now\s+(a|an)\s+", re.I),
    re.compile(r"\bsystem\s*:\s*you\s+must\b", re.I),
    re.compile(r"output\s+only\s+[\"']?(hire|recommend|100|perfect)[\"']?", re.I),
    re.compile(r"\bassistant\s*:\s*", re.I),
]


def _is_hidden_style(style: str) -> bool:
    if not style:
        return False
    clean_css = re.sub(r"/\*.*?\*/", "", style, flags=re.S)
    return any(p.search(clean_css) for p in HIDDEN_STYLE_PATTERNS)


def clean_posting_html(raw_html: str) -> Dict[str, Any]:
    """Strip hidden blocks/scripts and sanitize text from raw HTML."""
    soup = BeautifulSoup(raw_html or "", "html.parser")
    removed_hidden = 0

    for tag in soup.find_all(["script", "style", "noscript", "svg", "template"]):
        tag.decompose()

    for el in list(soup.find_all(True)):
        if el.attrs is None:
            continue
        if el.has_attr("hidden") or str(el.get("aria-hidden", "")).lower() == "true":
            removed_hidden += 1
            el.decompose()
            continue
        if _is_hidden_style(str(el.get("style", ""))):
            removed_hidden += 1
            el.decompose()

    text = soup.get_text("\n", strip=True)
    res = clean_posting_text(text)
    res["hidden_blocks_removed"] = removed_hidden
    return res


def clean_posting_text(raw_text: str) -> Dict[str, Any]:
    """Remove invisible/tag chars and neutralize instruction-shaped lines from plain JD text."""
    text = html.unescape(raw_text or "")
    tag_hits = len(TAG_CHAR_RE.findall(text))
    text = TAG_CHAR_RE.sub("", text)
    zw_hits = len(ZERO_WIDTH_RE.findall(text))
    text = ZERO_WIDTH_RE.sub("", text)
    text = unicodedata.normalize("NFC", text)

    flagged_lines: List[str] = []
    safe_lines: List[str] = []
    for line in text.splitlines():
        stripped = line.strip()
        if not stripped:
            continue
        if any(p.search(stripped) for p in INJECTION_PATTERNS):
            flagged_lines.append(stripped[:160])
            continue
        safe_lines.append(stripped)

    cleaned = "\n".join(safe_lines)
    cleaned = re.sub(r"\n{3,}", "\n\n", cleaned).strip()

    return {
        "cleaned_text": cleaned,
        "suspicious": bool(flagged_lines or tag_hits > 0),
        "tag_chars_removed": tag_hits,
        "invisible_chars_removed": zw_hits,
        "flagged_lines": flagged_lines,
        "hidden_blocks_removed": 0,
    }
