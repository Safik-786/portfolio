"""Re-render the original metro station voice announcements offline.

Requires the Indic Tiny TTS ONNX repositories placed under --model-root as
odia/, english/, hindi/ and NumPy, ONNX Runtime, FFmpeg. See the credit file
in public/audio/metro for pinned revisions, licences and model acquisition.
No network access or models needed by the published web app.
"""
import argparse
import json
from pathlib import Path
import subprocess
import sys
import tempfile
import wave

parser = argparse.ArgumentParser()
parser.add_argument("--model-root", required=True, type=Path)
parser.add_argument("--target", type=Path, help="Alternative announcement manifest and output directory")
parser.add_argument("--station", action="append", help="Render only this ID; repeat to select multiple stations")
args = parser.parse_args()
target = args.target or Path(__file__).resolve().parents[1] / "public" / "audio" / "metro"
manifest = json.loads((target / "announcements.json").read_text())
sys.path.insert(0, str(args.model_root / "odia"))
import numpy as np
from indic_tiny_tts import TinyTTSOnnx

def voice(wav, rate):
    data = np.asarray(wav, dtype=np.float32).reshape(-1)
    if not np.all(np.isfinite(data)) or data.size < rate * .6:
        raise ValueError("Invalid or short speech")
    # Consistent loudness for the three separately trained speakers.
    peak = max(float(np.max(np.abs(data))), 1e-6)
    mask = np.flatnonzero(np.abs(data) >= peak * .012)
    if len(mask) < rate * .15: raise ValueError("Nearly silent speech")
    data = data[max(0, mask[0] - int(rate * .07)):min(data.size, mask[-1] + int(rate * .09))]
    rms = max(float(np.sqrt(np.mean(data * data))), 1e-6)
    data *= min(.115 / rms, .86 / max(float(np.max(np.abs(data))), 1e-6))
    n = min(240, data.size // 2)
    data[:n] *= np.linspace(0, 1, n)
    data[-n:] *= np.linspace(1, 0, n)
    return data

selected = args.station or list(manifest["stations"])
if not set(selected).issubset(manifest["stations"]):
    parser.error("Unknown station ID")
parts = {station: [] for station in selected}
for li, language in enumerate(("odia", "english", "hindi")):
    model = TinyTTSOnnx.from_pretrained(str(args.model_root / language), threads=2)
    print(language, model.sample_rate, flush=True)
    if model.sample_rate != 24000: raise ValueError("Unexpected model sample rate")
    for station in parts:
        prompts = manifest["stations"][station]
        audio = voice(model.synthesize(prompts[li], voice="female", speed=1.10, seed=12), model.sample_rate)
        parts[station].append(audio)
        print(station, language, round(len(audio) / model.sample_rate, 2), flush=True)
    del model

metadata = json.loads((target / "timing.json").read_text()) if args.station else {}
for station, clips in parts.items():
    # ~250 ms inter-language break; seamless and consistent on every device.
    samples = np.concatenate([np.zeros(3600, np.float32), clips[0], np.zeros(6000,np.float32), clips[1],
                              np.zeros(6000,np.float32), clips[2], np.zeros(3600,np.float32)])
    with tempfile.TemporaryDirectory() as tmp:
        wav = Path(tmp) / "announcement.wav"
        with wave.open(str(wav), 'wb') as stream:
            stream.setnchannels(1); stream.setsampwidth(2); stream.setframerate(24000)
            stream.writeframes((np.clip(samples, -.99, .99) * 32767).astype("<i2").tobytes())
        subprocess.run(["ffmpeg", "-nostdin", "-v", "error", "-y", "-i", str(wav),
                        "-c:a", "libmp3lame", "-b:a", "48k", str(target / f"{station}.mp3")], check=True)
    metadata[station] = {"segmentSeconds": [round(len(c) / 24000, 3) for c in clips],
                         "totalSeconds": round(len(samples) / 24000, 3)}
(target / "timing.json").write_text(json.dumps(metadata, indent=2) + "\n")
