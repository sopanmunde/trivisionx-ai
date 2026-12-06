"""Deterministic rule matching for low-risk conversational messages.

Only exact normalized phrases match. Anything containing an additional task or
question falls through to the existing LLM/agent path.
"""

import random
from dataclasses import dataclass

from intelligence.normalizer import canonicalize_conversational_key, normalize_message

FALLBACK_RESPONSE = "I'm ready to help. What would you like to work on?"

LOCAL_INTENTS: tuple[str, ...] = (
    "greeting",
    "casual_greeting",
    "gratitude",
    "farewell",
    "product_identity",
    "static_help",
)


@dataclass(frozen=True)
class Rule:
    rule_id: str
    intent: str
    category: str
    phrases: frozenset[str]
    responses: tuple[str, ...]


@dataclass(frozen=True)
class RuleMatch:
    rule_id: str
    intent: str
    category: str
    phrase: str


_RULE_SPECS: tuple[tuple[str, str, str, tuple[str, ...], tuple[str, ...]], ...] = (
    (
        "greeting",
        "greeting",
        "greeting",
        (
            "hi",
            "hii",
            "hiii",
            "hello",
            "hey",
            "hiya",
            "heya",
            "howdy",
            "hola",
            "yo",
            "hi there",
            "hello there",
            "hey there",
            "namaste",
            "namaskar",
            "नमस्ते",
            "नमस्कार",
        ),
        (
            "Hello! How can I help you today?",
            "Hi there! What would you like to work on?",
            "Hey! Ready when you are. What can I do for you?",
        ),
    ),
    (
        "good_morning",
        "good_morning",
        "greeting",
        ("good morning", "morning", "gm", "सुप्रभात", "शुभ प्रभात"),
        (
            "Good morning! What would you like to look into today?",
            "Good morning. How can I help with your work?",
        ),
    ),
    (
        "good_afternoon",
        "good_afternoon",
        "greeting",
        ("good afternoon", "afternoon"),
        (
            "Good afternoon! What can I help you with?",
            "Good afternoon. What would you like to explore?",
        ),
    ),
    (
        "good_evening",
        "good_evening",
        "greeting",
        ("good evening", "evening", "शुभ संध्या"),
        (
            "Good evening! How can I help you today?",
            "Good evening. What would you like to work on?",
        ),
    ),
    (
        "thanks",
        "thanks",
        "gratitude",
        (
            "thanks",
            "thank you",
            "thank u",
            "thankyou",
            "thx",
            "ty",
            "tysm",
            "tx",
            "thanks a lot",
            "thank you very much",
            "thank you so much",
            "much appreciated",
            "appreciate it",
            "dhanyavaad",
            "dhanyavad",
            "shukriya",
            "धन्यवाद",
            "शुक्रिया",
        ),
        (
            "You're welcome! Let me know what you'd like to do next.",
            "Happy to help. What would you like to work on next?",
            "Anytime! What else can I do for you?",
        ),
    ),
    (
        "goodbye",
        "goodbye",
        "farewell",
        (
            "bye",
            "goodbye",
            "good bye",
            "bye bye",
            "byebye",
            "see you",
            "see ya",
            "cya",
            "take care",
            "good night",
            "goodnight",
            "gn",
            "talk soon",
            "alvida",
            "अलविदा",
        ),
        (
            "Goodbye! Feel free to return whenever you need help.",
            "See you next time. Have a great day!",
        ),
    ),
    (
        "how_are_you",
        "how_are_you",
        "casual_greeting",
        (
            "how are you",
            "how are u",
            "how r u",
            "how are you doing",
            "how you doing",
            "how's it going",
            "hows it going",
            "how is it going",
            "what's up",
            "whats up",
            "what up",
            "wassup",
            "sup",
            "how do you do",
            "kaise ho",
            "kaise hain",
            "kaise ho aap",
            "kaise hain aap",
            "कैसे हो",
            "कैसे हैं",
            "kasa ahes",
            "kase aahat",
            "कसं आहेस",
            "कसे आहात",
        ),
        (
            "I'm doing well and ready to help. What would you like to work on?",
            "All set to help with your next task. What can I do for you?",
            "Doing great! What would you like to explore?",
        ),
    ),
    (
        "product_identity",
        "product_identity",
        "product_identity",
        (
            "who are you",
            "what are you",
            "what is trivisionx",
            "what is trivisionx ai",
            "what's trivisionx",
            "whats trivisionx",
            "what's trivisionx ai",
            "whats trivisionx ai",
            "tell me about yourself",
            "tell me about trivisionx",
            "introduce yourself",
            "what do you do",
            "what is this platform",
            "what is this app",
        ),
        (
            (
                "I'm TriVisionX AI, your enterprise research and workflow "
                "automation assistant. I help with cited RAG research, coding, "
                "data analysis, competitive intelligence, and multi-step "
                "automations."
            ),
            (
                "TriVisionX AI is a multi-agent research and automation workspace "
                "supporting document Q&A, code generation, analysis, and visual "
                "DAG workflows. What would you like to tackle?"
            ),
        ),
    ),
    (
        "static_help",
        "static_help",
        "static_help",
        (
            "help",
            "help me",
            "what can you do",
            "how can you help",
            "how can you help me",
            "what can you help with",
            "commands",
            "show commands",
            "capabilities",
            "your capabilities",
            "how does this work",
            "how do i use this",
            "getting started",
        ),
        (
            (
                "I can help with cited document research, coding & debugging, "
                "data analysis, competitive briefs, and automation workflows. "
                "Ask a full question or upload a file to begin."
            ),
            (
                "You can ask questions about uploaded documents, request "
                "research summaries, write or review code, analyze datasets, or "
                "compile automation workflows. What would you like to do?"
            ),
        ),
    ),
)


def _build_rules() -> tuple[Rule, ...]:
    rules: list[Rule] = []
    for rule_id, intent, category, phrases, responses in _RULE_SPECS:
        normalized_phrases = frozenset(
            phrase for phrase in (normalize_message(p) for p in phrases) if phrase
        )
        rules.append(
            Rule(
                rule_id=rule_id,
                intent=intent,
                category=category,
                phrases=normalized_phrases,
                responses=responses,
            )
        )
    return tuple(rules)


DEFAULT_RULES = _build_rules()


class RuleEngine:
    """Matches normalized messages against the curated allowlist."""

    def __init__(
        self,
        rules: tuple[Rule, ...] | None = None,
        rng: random.Random | None = None,
    ) -> None:
        self._rules = rules if rules is not None else DEFAULT_RULES
        self._rng = rng if rng is not None else random.SystemRandom()
        self._last_index: dict[str, int] = {}
        responses: dict[str, tuple[str, ...]] = {}
        for rule in self._rules:
            responses.setdefault(rule.intent, rule.responses)
        self._responses_by_intent = responses

    @property
    def rules(self) -> tuple[Rule, ...]:
        return self._rules

    def match(self, text: str) -> RuleMatch | None:
        normalized = normalize_message(text)
        if not normalized:
            return None
        candidate = canonicalize_conversational_key(normalized)
        for rule in self._rules:
            if candidate in rule.phrases:
                return RuleMatch(
                    rule_id=rule.rule_id,
                    intent=rule.intent,
                    category=rule.category,
                    phrase=candidate,
                )
        return None

    def select_response(self, match: RuleMatch) -> str:
        responses = self._responses_by_intent.get(match.intent)
        if not responses:
            return FALLBACK_RESPONSE
        index = self._rng.randrange(len(responses))
        if len(responses) > 1 and index == self._last_index.get(match.intent):
            index = (index + 1) % len(responses)
        self._last_index[match.intent] = index
        return responses[index]


_default_engine: RuleEngine | None = None


def get_rule_engine() -> RuleEngine:
    global _default_engine
    if _default_engine is None:
        _default_engine = RuleEngine()
    return _default_engine
