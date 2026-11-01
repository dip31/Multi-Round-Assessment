"""Validation and deterministic selection for blueprint question pools."""

from __future__ import annotations

from typing import Any, Dict, Iterable, List, Tuple


def _text(value: Any) -> str:
    return str(value or "").strip()


def _matches(value: Any, expected: Any) -> bool:
    return _text(value).casefold() == _text(expected).casefold()


def deduplicate_pool(items: Iterable[Dict[str, Any]], round_type: str) -> List[Dict[str, Any]]:
    """Keep the first occurrence of each generated question/problem."""
    seen = set()
    result = []
    for item in items or []:
        if not isinstance(item, dict):
            continue
        key = _text(item.get("question_text") or item.get("question") or item.get("title"))
        if not key:
            continue
        fingerprint = (round_type, key.casefold())
        if fingerprint not in seen:
            seen.add(fingerprint)
            result.append(item)
    return result


def select_deterministic_pool(items: List[Dict[str, Any]], spec: Dict[str, Any]) -> List[Dict[str, Any]]:
    """Select one generated item for each scheduled position, then fill gaps."""
    required = int(spec.get("pool_size") or 0)
    positions = spec.get("positions") or []
    remaining = list(items or [])
    selected = []
    for position in positions[:required]:
        match_index = next(
            (
                index
                for index, item in enumerate(remaining)
                if _matches(item.get("topic"), position.get("topic"))
                and (
                    not position.get("difficulty")
                    or _matches(item.get("difficulty"), position.get("difficulty"))
                )
            ),
            None,
        )
        if match_index is None:
            continue
        selected.append(remaining.pop(match_index))
    selected.extend(remaining)
    return selected[:required]


def _validate_count(items: List[Dict[str, Any]], spec: Dict[str, Any], label: str) -> List[str]:
    required = int(spec.get("pool_size") or 0)
    return [] if len(items) == required else [
        f"expected {required} {label}, received {len(items)}"
    ]


def validate_aptitude_pool(items: List[Dict[str, Any]], spec: Dict[str, Any]) -> Tuple[bool, List[str]]:
    reasons = _validate_count(items, spec, "questions")
    allowed_topics = {_text(topic).casefold() for topic in spec.get("topics") or []}
    for index, item in enumerate(items, 1):
        required = ("question_text", "option_a", "option_b", "option_c", "option_d", "correct_option", "difficulty", "topic")
        missing = [field for field in required if not _text(item.get(field))]
        if missing:
            reasons.append(f"question {index} missing: {', '.join(missing)}")
        if allowed_topics and _text(item.get("topic")).casefold() not in allowed_topics:
            reasons.append(f"question {index} has an unapproved topic")
        if _text(item.get("correct_option")).upper() not in {"A", "B", "C", "D"}:
            reasons.append(f"question {index} has an invalid correct_option")
    return not reasons, reasons


def validate_coding_pool(items: List[Dict[str, Any]], spec: Dict[str, Any]) -> Tuple[bool, List[str]]:
    reasons = _validate_count(items, spec, "problems")
    allowed_topics = {_text(topic).casefold() for topic in spec.get("topics") or []}
    for index, item in enumerate(items, 1):
        required = ("title", "description", "difficulty", "topic", "constraints", "input_format", "output_format")
        missing = [field for field in required if not _text(item.get(field))]
        if missing:
            reasons.append(f"problem {index} missing: {', '.join(missing)}")
        if allowed_topics and _text(item.get("topic")).casefold() not in allowed_topics:
            reasons.append(f"problem {index} has an unapproved topic")
        cases = item.get("test_cases")
        if not isinstance(cases, list) or len(cases) < 2:
            reasons.append(f"problem {index} must contain at least two test cases")
    return not reasons, reasons


def validate_interview_pool(items: List[Dict[str, Any]], spec: Dict[str, Any]) -> Tuple[bool, List[str]]:
    reasons = _validate_count(items, spec, "questions")
    phase = _text(spec.get("phase")).upper()
    allowed_topics = {_text(topic).casefold() for topic in spec.get("topics") or []}
    for index, item in enumerate(items, 1):
        required = ("question", "difficulty", "topic", "phase", "expected_answer", "evaluation_criteria")
        missing = [field for field in required if not _text(item.get(field))]
        if missing:
            reasons.append(f"question {index} missing: {', '.join(missing)}")
        if phase and _text(item.get("phase")).upper() != phase:
            reasons.append(f"question {index} has the wrong phase")
        if allowed_topics and _text(item.get("topic")).casefold() not in allowed_topics:
            reasons.append(f"question {index} has an unapproved topic")
    return not reasons, reasons


def missing_interview_topics(items: List[Dict[str, Any]], spec: Dict[str, Any]) -> List[str]:
    present = {_text(item.get("topic")).casefold() for item in items or []}
    return [
        topic for topic in spec.get("topics") or []
        if _text(topic).casefold() not in present
    ]
