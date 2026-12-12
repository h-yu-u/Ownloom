import unittest

from mlx_studio_runtime.adapters.text_engines.chat_messages import (
    fake_chunks,
    fold_text_background,
)


class ChatMessageShapeTests(unittest.TestCase):
    def test_single_turn_is_left_unchanged_for_image_prompts(self) -> None:
        messages = [{"role": "user", "content": "describe"}]
        self.assertEqual(fold_text_background(messages), messages)

    def test_earlier_turns_become_text_background_of_the_last_user_turn(self) -> None:
        folded = fold_text_background(
            [
                {"role": "system", "content": "be brief"},
                {"role": "assistant", "content": "ok"},
                {"role": "user", "content": "what is this?"},
            ]
        )
        self.assertEqual(
            folded,
            [
                {
                    "role": "user",
                    "content": "<文字背景>\nsystem: be brief\nassistant: ok\n</文字背景>\n"
                    "what is this?",
                }
            ],
        )

    def test_fake_reply_streams_the_prompt_back_in_small_pieces(self) -> None:
        chunks = list(fake_chunks("  hello  "))
        self.assertTrue(all(len(chunk) <= 5 for chunk in chunks))
        self.assertTrue("".join(chunks).startswith("FakeEngine received: hello\n"))


if __name__ == "__main__":
    unittest.main()
