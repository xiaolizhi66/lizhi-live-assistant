"""Local speech worker. Only bundled, synthetic adult voice references are used."""
import base64
import io
import json
import os
from pathlib import Path
import sys

os.environ.update(HF_HUB_OFFLINE="1", TRANSFORMERS_OFFLINE="1",
                  HF_HUB_DISABLE_TELEMETRY="1", TOKENIZERS_PARALLELISM="false")

# Keep model progress messages out of the one-line request/response protocol.
output = sys.stdout
sys.stdout = sys.stderr

import numpy as np
import soundfile as sf
import torch
from faster_qwen3_tts import FasterQwen3TTS


ROOT = Path(__file__).parent
VOICES = json.loads((ROOT / "actors.json").read_text("utf-8"))
ORIGINAL_SEEDS = {"qinghe": 431, "qiyue": 111, "zhiyi": 111}
# Transcript of the exact recording played by VoiceActor.RenderAsync.
PREVIEW_TEXT = "哎呀，小星星，你来啦？快来陪我聊会儿天吧。"


def load_model(low_vram=False):
    torch.set_num_threads(3)
    if low_vram:
        import low_vram as compact
        model = compact.load(str(Path("model").resolve()))
    else:
        model = FasterQwen3TTS.from_pretrained(
            str(Path("model").resolve()), device="cuda:0", dtype=torch.bfloat16,
            attn_implementation="sdpa", max_seq_len=1024, local_files_only=True,
        )
        model.warmup()
    # Single-utterance requests have no left padding. Prepare that mask table
    # before announcing readiness, instead of blocking the first viewer.
    with torch.inference_mode():
        mask = torch.ones(1, 1, dtype=torch.long, device=model.device)
        model.talker_graph.set_generation_state(mask, None)
    return model


def voice_options(voice, mood, text):
    if voice not in VOICES or mood not in ("bright", "warm", "original"):
        raise ValueError("Unknown voice or mood")
    path = ROOT / "preview" / ("" if voice == "yelan" else voice) / (mood + ".wav")
    torch.manual_seed(ORIGINAL_SEEDS.get(voice, 307) if mood == "original" else 307)
    return dict(
        text=text, language="Chinese", ref_audio=str(path), ref_text=PREVIEW_TEXT,
        non_streaming_mode=True, temperature=0.8, top_k=35,
        max_new_tokens=min(700, max(96, 7 * len(text) + 36)),
    )


def render(model, voice, mood, text):
    waves, rate = model.generate_voice_clone(**voice_options(voice, mood, text))
    wave = waves[0]
    if len(wave) < rate // 6 or not np.isfinite(wave).all():
        raise ValueError("Invalid speech")
    # Leave a little room before soft consonants and at the end of a breath.
    active = np.flatnonzero(np.abs(wave) > 0.004)
    if not len(active):
        raise ValueError("No speech")
    wave = wave[max(0, active[0] - rate // 12):active[-1] + rate // 6].copy()
    peak = np.max(np.abs(wave))
    wave *= min(2.5, 0.85 / peak, 0.078 / np.sqrt(np.mean(wave ** 2)))
    fade = np.linspace(0, 1, min(rate // 200, len(wave) // 2))
    wave[:len(fade)] *= fade
    wave[-len(fade):] *= fade[::-1]
    return wave, rate


def phrases(text):
    while text:
        end = min(len(text), 80)
        if len(text) > end:
            pause = max(text.rfind(c, 20, end) for c in "，。！？,.!?")
            if pause >= 0:
                end = pause + 1
        yield text[:end]
        text = text[end:].strip()


def speak(model, voice, mood, text):
    with io.BytesIO() as result:
        with sf.SoundFile(result, "w", samplerate=24000, channels=1, format="WAV", subtype="PCM_16") as file:
            for phrase in phrases(text):
                wave, rate = render(model, voice, mood, phrase)
                if rate != file.samplerate:
                    raise ValueError("Unexpected sample rate")
                file.write(wave)
        return result.getvalue()


if __name__ == "__main__":
    # The desktop launches Python in isolated mode without the script directory.
    sys.path.insert(0, str(ROOT))
    from live_audio import stream_pcm
    compact_mode = "--low-vram" in sys.argv
    model = load_model(compact_mode)
    if "--prime" in sys.argv:
        # Warm the selected reference, sampling kernels and decoder before "ready".
        # Discard this first packet. Every real request resets its own seed.
        voice, mood = sys.argv[sys.argv.index("--prime") + 1:][:2]
        next(stream_pcm(model, **voice_options(voice, mood, "欢迎来到直播间！")))
        torch.cuda.empty_cache()
    lines = sys.stdin
    if compact_mode:
        from low_vram import requests
        lines = requests(model, sys.stdin)
    print("ready", file=output, flush=True)
    for line in lines:
        try:
            streaming = line.startswith("stream ")
            voice, mood, encoded = line.removeprefix("stream ").strip().split(" ", 2)
            text = base64.b64decode(encoded, validate=True).decode()
            if streaming:
                for phrase in phrases(text):
                    for pcm in stream_pcm(model, **voice_options(voice, mood, phrase)):
                        print("pcm " + base64.b64encode(pcm).decode("ascii"), file=output, flush=True)
                response = "end"
            else:
                response = base64.b64encode(speak(model, voice, mood, text)).decode("ascii")
        except Exception:
            response = "failed"
        print(response, file=output, flush=True)
