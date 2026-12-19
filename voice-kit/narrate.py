"""Read script.txt with Kokoro and save a local WAV file."""
from pathlib import Path
import soundfile as sf
from kokoro_onnx import Kokoro

folder = Path(__file__).resolve().parent
model = folder / "kokoro-v1.0.fp16.onnx"
voices = folder / "voices-v1.0.bin"
for path in (model, voices):
    if not path.is_file():
        raise SystemExit(f"Missing {path.name}. See START-HERE.html, step 1.")
text = (folder / "script.txt").read_text(encoding="utf-8-sig").strip()
if not text:
    raise SystemExit("Write a sentence in script.txt and save it first.")
engine = Kokoro(str(model), str(voices))
audio, rate = engine.create(text, voice="af_bella", speed=1.0, lang="en-us")
sf.write(folder / "voice.wav", audio, rate)
print(f"Saved voice.wav ({len(audio) / rate:.1f} seconds)")
