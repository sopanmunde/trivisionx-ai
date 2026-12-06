"""Safe message normalization for deterministic rule matching.

The original user message is never altered for downstream processing; this
module only produces a comparison key.
"""

import re
import unicodedata

_WHITESPACE_RE = re.compile(r"\s+")
_ZERO_WIDTH_RE = re.compile(r"[\u200b-\u200f\u202a-\u202e\ufeff\u00ad]")
_EDGE_PUNCTUATION = (
    " \t\r\n.,!?;:\"'`()[]{}<>-\u2014\u2013\u2026\u3002\uff01\uff1f\u3001"
)


def normalize_message(text: str) -> str:
    """Return a lowercase comparison key with edge noise removed.

    Internal punctuation is preserved so mixed-intent messages such as
    ``"hi, research the latest RAG methods"`` do not collapse to ``"hi"``.
    """
    normalized = unicodedata.normalize("NFKC", text or "")
    normalized = _ZERO_WIDTH_RE.sub("", normalized)

    cleaned_chars: list[str] = []
    for char in normalized:
        if char.isspace():
            cleaned_chars.append(" ")
            continue
        category = unicodedata.category(char)
        if category.startswith(("S", "C")):
            continue
        cleaned_chars.append(char)

    normalized = _WHITESPACE_RE.sub(" ", "".join(cleaned_chars)).strip()
    normalized = normalized.casefold()
    return normalized.strip(_EDGE_PUNCTUATION)


_ELONGATION_PATTERNS: tuple[tuple[re.Pattern[str], str], ...] = (
    (re.compile(r"^h+i+$"), "hi"),
    (re.compile(r"^h+e+y+$"), "hey"),
    (re.compile(r"^h+e+l+o+$"), "hello"),
    (re.compile(r"^h+i+y+a+$"), "hiya"),
    (re.compile(r"^h+e+y+a+$"), "heya"),
    (re.compile(r"^h+o+l+a+$"), "hola"),
    (re.compile(r"^y+o+$"), "yo"),
    (re.compile(r"^s+u+p+$"), "sup"),
    (re.compile(r"^t+h+a+n+k+s+$"), "thanks"),
    (re.compile(r"^t+h+a+n+k+\s+y+o+u+$"), "thank you"),
    (re.compile(r"^t+h+x+$"), "thx"),
    (re.compile(r"^t+y+$"), "ty"),
    (re.compile(r"^b+y+e+$"), "bye"),
    (re.compile(r"^b+y+e+\s+b+y+e+$"), "bye bye"),
    (re.compile(r"^g+o+o+d+\s*b+y+e+$"), "goodbye"),
    (re.compile(r"^s+e+e+\s+y+a+$"), "see ya"),
    (re.compile(r"^s+e+e+\s+y+o+u+$"), "see you"),
)


def canonicalize_conversational_key(normalized: str) -> str:
    """Collapse full-string elongated conversational variants conservatively.

    Only whole-message matches against anchored patterns are canonicalized, so
    mixed inputs like ``"hii, explain LangGraph"`` remain untouched.
    """
    for pattern, canonical in _ELONGATION_PATTERNS:
        if pattern.fullmatch(normalized):
            return canonical
    return normalized


def word_count(text: str) -> int:
    """Count whitespace-delimited words in a normalized or raw string."""
    normalized = normalize_message(text)
    return len(normalized.split()) if normalized else 0
