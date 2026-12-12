"""Chat message shapes the text engines accept, independent of any MLX package."""

from collections.abc import Iterator
from typing import cast

__all__ = ["fake_chunks", "fold_text_background", "normalize_messages"]


def normalize_messages(messages: object, prompt: str) -> list[dict[str, str]]:
    if not isinstance(messages, list):
        return [{"role": "user", "content": prompt}]
    normalized: list[dict[str, str]] = []
    for value in messages:
        if not isinstance(value, dict):
            raise ValueError("MESSAGE_STRUCTURE_UNSUPPORTED")
        message = cast(dict[str, object], value)
        role = message.get("role")
        content = message.get("content")
        if (
            not isinstance(role, str)
            or role
            not in {
                "user",
                "assistant",
                "system",
            }
            or not isinstance(content, str)
        ):
            raise ValueError("MESSAGE_STRUCTURE_UNSUPPORTED")
        normalized.append({"role": role, "content": content})
    return normalized or [{"role": "user", "content": prompt}]


def fold_text_background(messages: list[dict[str, str]]) -> list[dict[str, str]]:
    """Fold earlier turns into the last user turn, as image prompts accept one message."""
    if len(messages) < 2:
        return messages
    background = "\n".join(f"{item['role']}: {item['content']}" for item in messages[:-1])
    content = "<文字背景>\n" + background + "\n</文字背景>\n" + messages[-1]["content"]
    return [{"role": "user", "content": content}]


def fake_chunks(prompt: str) -> Iterator[str]:
    """FakeEngine reply, streamed in five-character pieces for UI and protocol tests."""
    reply = (
        f"FakeEngine received: {prompt.strip()}\n"
        "This response is streamed for UI and protocol development."
    )
    for start in range(0, len(reply), 5):
        yield reply[start : start + 5]
