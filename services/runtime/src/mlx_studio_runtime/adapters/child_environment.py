"""Environment allowlist for offline child processes that handle untrusted inputs."""

from collections.abc import Mapping

# System, locale and PyInstaller one-file variables. The `_PYI_`/`_MEI` entries let a
# frozen child reuse the parent's extracted bundle instead of unpacking a new copy.
_EXACT = frozenset(
    {
        "HOME",
        "LANG",
        "LOGNAME",
        "PATH",
        "PYTHONDONTWRITEBYTECODE",
        "PYTHONUNBUFFERED",
        "PYTHONUTF8",
        "SHELL",
        "TEMP",
        "TMP",
        "TMPDIR",
        "TZ",
        "USER",
        "__CF_USER_TEXT_ENCODING",
    }
)
_PREFIXES = (
    "LC_",
    "_PYI_",
    "_MEI",
    "MLX_",
    "METAL_",
    "MTL_",
    "HF_",
    "HUGGINGFACE_",
    "TRANSFORMERS_",
)
# Never forwarded even under an allowed prefix: these children need no credentials.
_SECRET_MARKERS = ("TOKEN", "SECRET", "PASSWORD", "API_KEY", "CREDENTIAL")


def offline_child_environment(source: Mapping[str, str]) -> dict[str, str]:
    """Return the variables an offline Worker or parser child may inherit."""
    return {
        key: value
        for key, value in source.items()
        if (key in _EXACT or key.startswith(_PREFIXES))
        and not any(marker in key.upper() for marker in _SECRET_MARKERS)
    }
