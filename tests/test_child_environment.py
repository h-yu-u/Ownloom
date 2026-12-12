import unittest

from mlx_studio_runtime.adapters.child_environment import offline_child_environment


class OfflineChildEnvironmentTests(unittest.TestCase):
    def test_keeps_system_locale_bundle_and_offline_model_settings(self) -> None:
        source = {
            "PATH": "/usr/bin",
            "HOME": "/Users/a",
            "TMPDIR": "/tmp/x",
            "LANG": "en_US.UTF-8",
            "LC_ALL": "C",
            "_PYI_APPLICATION_HOME_DIR": "/tmp/_MEI1",
            "_MEIPASS2": "/tmp/_MEI1",
            "MLX_STUDIO_IMAGE_OUTPUT_ROOT": "/data/images",
            "MTL_DEBUG_LAYER": "0",
            "HF_HUB_OFFLINE": "1",
            "HF_HOME": "/models/hf",
            "TRANSFORMERS_OFFLINE": "1",
        }

        self.assertEqual(offline_child_environment(source), source)

    def test_drops_runtime_tokens_credentials_and_unlisted_variables(self) -> None:
        source = {
            "PATH": "/usr/bin",
            "MLX_STUDIO_SESSION_TOKEN": "desktop",
            "MLX_STUDIO_EXTERNAL_API_TOKEN": "external",
            "HF_TOKEN": "hf_secret",
            "HUGGINGFACE_HUB_TOKEN": "hf_secret",
            "MLX_STUDIO_TAVILY_API_KEY": "key",
            "HF_password": "lowercase",
            "AWS_SECRET_ACCESS_KEY": "aws",
            "OPENAI_API_KEY": "openai",
            "GITHUB_TOKEN": "gh",
            "SSH_AUTH_SOCK": "/tmp/agent",
            "HTTPS_PROXY": "http://proxy",
        }

        self.assertEqual(offline_child_environment(source), {"PATH": "/usr/bin"})


if __name__ == "__main__":
    unittest.main()
