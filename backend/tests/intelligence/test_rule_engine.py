"""Tests for deterministic pre-LLM rule matching and reply selection."""

import os
import random
import sys

sys.path.insert(0, os.path.join(os.path.dirname(__file__), "..", "..", "src"))

from intelligence.normalizer import normalize_message
from intelligence.rule_engine import DEFAULT_RULES, RuleEngine


def _engine(rng: random.Random | None = None) -> RuleEngine:
    return RuleEngine(rng=rng)


APPROVED_BY_INTENT = {rule.intent: set(rule.responses) for rule in DEFAULT_RULES}


def test_exact_greetings_match():
    engine = _engine()
    for phrase, expected in [
        ("hi", "greeting"),
        ("hello", "greeting"),
        ("hey", "greeting"),
        ("good morning", "good_morning"),
        ("good afternoon", "good_afternoon"),
        ("good evening", "good_evening"),
        ("thanks", "thanks"),
        ("thank you", "thanks"),
        ("bye", "goodbye"),
        ("goodbye", "goodbye"),
        ("how are you", "how_are_you"),
    ]:
        match = engine.match(phrase)
        assert match is not None, phrase
        assert match.intent == expected, phrase


def test_case_whitespace_and_edge_punctuation_normalized():
    engine = _engine()
    for phrase in [
        "  HeLLo  ",
        "HELLO!!!",
        "hello...",
        "  good   morning? ",
        "Thanks!",
    ]:
        assert engine.match(phrase) is not None, phrase


def test_empty_and_symbol_only_input_does_not_match():
    engine = _engine()
    for phrase in ["", "   ", "!!!", "🙂", "\u200b\u200b"]:
        assert engine.match(phrase) is None, repr(phrase)


def test_unknown_phrases_fall_through():
    engine = _engine()
    for phrase in [
        "what is retrieval augmented generation",
        "summarize the attached report",
        "write a python function",
    ]:
        assert engine.match(phrase) is None, phrase


def test_mixed_greeting_and_task_is_not_intercepted():
    engine = _engine()
    for phrase in [
        "Hi, research the latest RAG methods",
        "Hello, analyze this PDF",
        "How are you? Also write a Python script",
        "thanks, now summarize this document",
        "good morning please plan a market analysis",
    ]:
        assert engine.match(phrase) is None, phrase


def test_multilingual_greetings_match_individually():
    engine = _engine()
    for phrase, expected in [
        ("नमस्ते", "greeting"),
        ("नमस्कार", "greeting"),
        ("धन्यवाद", "thanks"),
        ("शुक्रिया", "thanks"),
        ("अलविदा", "goodbye"),
        ("कैसे हैं", "how_are_you"),
        ("कसं आहेस", "how_are_you"),
    ]:
        match = engine.match(phrase)
        assert match is not None, phrase
        assert match.intent == expected, phrase


def test_response_selection_always_returns_approved_response():
    engine = _engine(random.SystemRandom())
    for phrase in ["hi", "thanks", "how are you", "bye"]:
        match = engine.match(phrase)
        assert match is not None
        responses = APPROVED_BY_INTENT[match.intent]
        for _ in range(50):
            assert engine.select_response(match) in responses


def test_response_selection_avoids_immediate_repeat():
    class FixedRng(random.Random):
        def randrange(self, start, stop=None, step=1):
            return 0

    engine = RuleEngine(rng=FixedRng(0))
    match = engine.match("how are you")
    assert match is not None
    first = engine.select_response(match)
    second = engine.select_response(match)
    assert first != second


def test_normalizer_preserves_internal_punctuation():
    assert normalize_message("Hi, research this") == "hi, research this"
    assert normalize_message("How are you? Also code") == "how are you? also code"
