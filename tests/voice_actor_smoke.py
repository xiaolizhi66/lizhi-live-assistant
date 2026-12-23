"""Exercise the optional GPU voice through its actual offline pipe protocol."""
import base64
import io
import json
from pathlib import Path
import subprocess
import wave


def check_wave(data):
    with wave.open(io.BytesIO(data)) as audio:
        assert audio.getnchannels() == 1 and audio.getsampwidth() == 2
        assert audio.getframerate() == 24000 and audio.getnframes() > 5000


def main():
    root = Path(__file__).resolve().parents[1]
    runtime = root / "dist" / "Shengban-Voice"
    source = root / "src" / "voice"
    voices = json.loads((source / "actors.json").read_text("utf-8"))
    assert "yelan" in voices and len(voices) >= 4
    previews = set()
    for voice in voices:
        folder = "" if voice == "yelan" else voice
        for mood in ("bright", "warm", "original"):
            preview = (source / "preview" / folder / (mood + ".wav")).read_bytes()
            check_wave(preview)
            check_wave((source / "reference" / folder / (mood + ".wav")).read_bytes())
            previews.add(preview)
    assert len(previews) == 3 * len(voices)
    requests = [(voice, mood, text) for voice in voices for mood, text in (
        ("bright", "欢迎风铃来到直播间！"),
        ("warm", "谢谢星星送来的3个小心心！"),
        ("original", "小星星说，主播晚上好呀！"),
    )]
    lines = [f"{voice} {mood} ".encode() + base64.b64encode(text.encode()) for voice, mood, text in requests]

    def render(*flags):
        stream = b"stream " + lines[0]
        result = subprocess.run(
            [runtime / "runtime" / "python.exe", "-I", "-B", "-X", "utf8", "-u", source / "perform.py",
             *flags, "--prime", "zhiyi", "bright"],
            cwd=runtime, input=b"\n".join([*lines, stream]) + b"\n", stdout=subprocess.PIPE, check=True, timeout=210,
        )
        ready, *responses = result.stdout.splitlines()
        records, packets = responses[:len(lines)], responses[len(lines):]
        assert ready == b"ready" and len(set(records)) == len(records) == len(requests)
        for record in records:
            check_wave(base64.b64decode(record, validate=True))
        assert len(packets) >= 3 and packets.pop() == b"end"
        assert all(part.startswith(b"pcm ") for part in packets)
        pcm = b"".join(base64.b64decode(part[4:], validate=True) for part in packets)
        with wave.open(io.BytesIO(base64.b64decode(records[0]))) as original:
            assert len(pcm) % 2 == 0 and any(pcm)
            assert abs(len(pcm) // 2 - original.getnframes()) < 24000 // 2
        return records

    standard = render()
    compact = render("--low-vram")
    for request, before, after in zip(requests, standard, compact):
        assert before == after, request
    print(f"{len(voices)} voices, {len(previews)} previews, {len(requests)} identical WAVs in both modes.")


if __name__ == "__main__":
    main()
