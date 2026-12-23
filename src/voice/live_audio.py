"""Emit 24 kHz PCM as the same full-text voice-cloning request is decoded."""
import numpy as np
import torch
from faster_qwen3_tts.streaming import fast_generate_streaming


@torch.inference_mode()
def stream_pcm(model, text, language, ref_audio, ref_text, non_streaming_mode, **sampling):
    core, talker, config, inputs, mask, trailing, pad, reference = model._prepare_generation(
        text=text, language=language, ref_audio=ref_audio, ref_text=ref_text,
        non_streaming_mode=non_streaming_mode,
    )
    frames = fast_generate_streaming(
        talker, inputs, mask, trailing, pad, config, model.predictor_graph, model.talker_graph,
        chunk_size=7, **sampling,
    )
    # Decode the full prefix with the original reference. Hold back the last
    # codec frame so the decoder has context across each packet boundary.
    codes = [reference.to(inputs.device)]
    start = cursor = gain = None
    for chunk, _ in frames:
        codes.append(chunk)
        all_codes = torch.cat(codes, dim=0)
        audio, rate = core.speech_tokenizer.decode({"audio_codes": all_codes.unsqueeze(0)})
        wave = audio[0]
        if rate != 24000 or not np.isfinite(wave).all():
            raise ValueError("Invalid speech")
        frame_size = len(wave) // len(all_codes)
        wave = wave[int(len(reference) / len(all_codes) * len(wave)):]
        if start is None:
            active = np.flatnonzero(np.abs(wave) > 0.004)
            if not len(active):
                continue
            start = cursor = max(0, active[0] - rate // 12)
        end = len(wave) - frame_size
        if end <= cursor:
            continue
        # Use the same loudness targets as file playback. Ease gain changes
        # across the packet instead of normalizing each packet independently.
        speech = wave[start:]
        target = min(2.5, 0.85 / np.max(np.abs(speech)), 0.078 / np.sqrt(np.mean(speech ** 2)))
        part = wave[cursor:end] * np.linspace(gain or target, target, end - cursor, dtype=np.float32)
        if cursor == start:
            fade = min(len(part), rate // 200)
            part[:fade] *= np.linspace(0, 1, fade)
        yield pcm16(part)
        gain = target
        cursor = end
    if gain is None:
        raise ValueError("No speech")
    tail = wave[cursor:] * gain
    fade = min(len(tail), rate // 200)
    tail[-fade:] *= np.linspace(1, 0, fade)
    yield pcm16(tail)


def pcm16(samples):
    return (np.clip(samples, -0.999, 0.999) * 32768).astype('<i2').tobytes()
