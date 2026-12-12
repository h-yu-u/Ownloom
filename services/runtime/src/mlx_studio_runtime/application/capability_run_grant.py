"""A run's capability grant and the model checks it must pass before and while it runs."""

import asyncio
import json
from dataclasses import dataclass, field
from typing import Any

from mlx_studio_runtime.application.builtin_tool_bridge import BuiltinToolBridge
from mlx_studio_runtime.domain.errors import RuntimeErrorInfo, RuntimeFault
from mlx_studio_runtime.domain.models import ModelManifest


def fault(code: str) -> RuntimeFault:
    return RuntimeFault(RuntimeErrorInfo(code, "运行能力授权无效或已停止"))


@dataclass
class RunGrant:
    run_id: str
    snapshot: dict[str, Any]
    model_id: str
    generation: str
    bootstrap: str
    expires: float
    cache_scope: str | None = None
    model_identities: dict[str, str] = field(default_factory=dict)
    voice_version: int | None = None
    token: str | None = None
    accepting: bool = True
    lock: asyncio.Lock = field(default_factory=asyncio.Lock)


def validate_run_models(
    models: dict[str, ModelManifest],
    bridge: BuiltinToolBridge,
    snapshot: dict[str, Any],
    model_id: str,
) -> None:
    """Reject a run whose model or media bindings cannot serve its tools."""
    if model_id not in models or "text" not in models[model_id].output_modalities:
        raise fault("MODEL_NOT_FOUND")
    bindings = snapshot.get("mediaBindings", {})
    for tool in snapshot["tools"]:
        if tool["serverId"] != "builtin":
            continue
        if snapshot["workspace"] == "coding" and snapshot.get("mode", "develop") != "develop":
            raise fault("READ_ONLY_MODE")
        field_name, modality = (
            ("imageModelId", "image")
            if tool["originalName"] == "image_generate"
            else ("speechModelId", "audio")
        )
        model = models.get(bindings.get(field_name, ""))
        if not model or modality not in model.output_modalities:
            raise fault("CAPABILITY_MODEL_REQUIRED")
        if modality == "audio":
            from mlx_studio_runtime.domain.speech import SpeechParameters, validate_speech

            validate_speech(
                SpeechParameters(
                    model.id,
                    bindings["speechMode"],
                    "check",
                    speaker=bindings.get("speaker"),
                    voice_id=bindings.get("voiceId"),
                ),
                model.speech,
            )
            if bindings["speechMode"] == "clone":
                voice = bridge.speech.voices.get(bindings["voiceId"])
                if not voice["consent"] or not str(voice["reference_text"]).strip():
                    raise fault("VOICE_REFERENCE_INVALID")
                bridge.speech.voices.content(str(voice["reference_asset_id"]))


def validate_run_identities(
    models: dict[str, ModelManifest], bridge: BuiltinToolBridge, grant: RunGrant
) -> None:
    """Reject a run whose models or cloned voice changed after it was granted."""
    for identifier, identity in grant.model_identities.items():
        model = models.get(identifier)
        if model is None or json.dumps(model.to_dict(), sort_keys=True) != identity:
            raise fault("CAPABILITY_MODEL_CHANGED")
    if grant.voice_version is not None:
        voice_id = grant.snapshot["mediaBindings"]["voiceId"]
        if bridge.speech.voices.get(voice_id)["version"] != grant.voice_version:
            raise fault("CAPABILITY_INPUT_CHANGED")
