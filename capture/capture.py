#!/usr/bin/env -S uv run --script
# /// script
# requires-python = ">=3.11"
# dependencies = ["catap", "websockets"]
# ///
"""Capture: system sound (catap) + microphone (ffmpeg) -> voxmlx-serve -> transcript.jsonl

Two independent tracks, so the speaker is known without diarization:
  "moi"    = the microphone
  "autres" = everything the Mac plays (the other people on the call)

Usage: capture.py NAME [--mics default|all|0,2] [--list-mics] [--url ws://127.0.0.1:8765/v1/realtime]
Writes ~/.live-meeting/meetings/<date>_<NAME>/transcript.jsonl and points
~/.live-meeting/current at that folder. Ctrl+C to stop.
"""
import argparse, base64, json, os, subprocess, sys, threading, time
from datetime import datetime
from pathlib import Path
from websockets.sync.client import connect

HOME = Path(os.environ.get("LMC_HOME", Path.home() / ".live-meeting"))
FLUSH_IDLE = 3.0      # seconds without new words -> close the segment
FLUSH_CHARS = 220     # long run without punctuation -> close anyway
ENDS = (".", "?", "!", "…")

def load_vocab():
    """vocab.json: {"Correct name": ["bad variant", ...]} -> list of (regex, correct)."""
    import re
    try: v = json.loads((HOME / "vocab.json").read_text())
    except Exception: return []
    return [(re.compile(r"\b(" + "|".join(map(re.escape, bad)) + r")\b", re.I), good) for good, bad in v.items() if bad]

class Store:
    def __init__(self, folder: Path):
        self.vocab = load_vocab()
        self.f = open(folder / "transcript.jsonl", "a", buffering=1)
        self.lock = threading.Lock()
        self.t0 = time.time()
    def write(self, speaker: str, text: str):
        text = text.strip()
        for rx, good in self.vocab: text = rx.sub(good, text)
        if not text: return
        now = time.time()
        rec = {"ts": round(now - self.t0, 1), "at": datetime.fromtimestamp(now).isoformat(timespec="seconds"),
               "speaker": speaker, "text": text}
        with self.lock:
            self.f.write(json.dumps(rec, ensure_ascii=False) + "\n")

class Track:
    """One audio source -> ffmpeg (16 kHz mono s16) -> websocket -> segments."""
    def __init__(self, speaker, store, url, ffmpeg_in):
        self.speaker, self.store, self.url = speaker, store, url
        self.ff = subprocess.Popen(
            ["ffmpeg", "-loglevel", "error", *ffmpeg_in, "-ac", "1", "-ar", "16000", "-f", "s16le", "-"],
            stdin=subprocess.PIPE, stdout=subprocess.PIPE)
        self.buf, self.last, self.stop = "", time.time(), False
        self.ws = connect(url, max_size=None, open_timeout=10)
        self.ws.recv()  # session.created
        threading.Thread(target=self._send, daemon=True).start()
        threading.Thread(target=self._recv, daemon=True).start()
        threading.Thread(target=self._idle, daemon=True).start()
    def feed(self, data: bytes):  # raw audio into ffmpeg (system track only)
        try: self.ff.stdin.write(data); self.ff.stdin.flush()
        except (BrokenPipeError, ValueError): pass
    def _send(self):
        while not self.stop:
            chunk = self.ff.stdout.read(3200)  # 100 ms
            if not chunk: break
            self.ws.send(json.dumps({"type": "input_audio_buffer.append",
                                     "audio": base64.b64encode(chunk).decode()}))
    def _recv(self):
        try:
            for m in self.ws:
                d = json.loads(m)
                if d["type"] == "response.audio_transcript.delta":
                    self.buf += d["delta"]; self.last = time.time()
                    if self.buf.rstrip().endswith(ENDS) or len(self.buf) > FLUSH_CHARS: self.flush()
                elif d["type"] == "response.audio_transcript.done":
                    self.flush()
        except Exception as e:
            print(f"[{self.speaker}] connexion fermée: {e}", file=sys.stderr)
    def _idle(self):
        while not self.stop:
            time.sleep(0.5)
            if self.buf and time.time() - self.last > FLUSH_IDLE: self.flush()
    def flush(self):
        b, self.buf = self.buf, ""
        self.store.write(self.speaker, b)
        if b.strip(): print(f"{self.speaker:7}| {b.strip()}", flush=True)
    def close(self):
        self.stop = True
        try: self.ff.stdin.close()
        except Exception: pass
        self.ff.terminate(); self.flush()

SKIP_VIRTUAL = ("teams audio", "aggregate", "blackhole", "loopback", "zoom", "multi-output")

def list_mics():
    """[(index, name)] of avfoundation audio inputs, virtual devices excluded."""
    out = subprocess.run(["ffmpeg", "-f", "avfoundation", "-list_devices", "true", "-i", ""],
                         capture_output=True, text=True).stderr
    mics, in_audio = [], False
    for line in out.splitlines():
        if "audio devices" in line: in_audio = True; continue
        if in_audio and "] [" in line:
            idx, name = line.split("] [", 1)[1].split("] ", 1)
            if not any(v in name.lower() for v in SKIP_VIRTUAL): mics.append((idx, name.strip()))
    return mics

def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("name")
    ap.add_argument("--mics", default="default", help='microphones: "default" (the Mac\'s default input), "all" (every physical input), '
                    'or avfoundation indexes "0,2" (see --list-mics). The first one is "moi", the others are labelled "micro <name>"')
    ap.add_argument("--list-mics", action="store_true")
    ap.add_argument("--url", default="ws://127.0.0.1:8765/v1/realtime")
    ap.add_argument("--no-system", action="store_true", help="micro seul (test)")
    a = ap.parse_args()
    available = list_mics()
    if a.list_mics:
        for i, n in available: print(i, n)
        return
    names = dict(available)
    ids = [i for i, _ in available] if a.mics == "all" else a.mics.split(",")  # "default" is understood by avfoundation

    folder = HOME / "meetings" / f"{datetime.now():%Y-%m-%d_%H%M}_{a.name}"
    folder.mkdir(parents=True, exist_ok=True)
    (HOME / "current").write_text(str(folder))
    store = Store(folder)
    print(f"Réunion: {folder}", flush=True)

    tracks = []
    for n, i in enumerate(ids):
        label = "moi" if n == 0 else f"micro {names.get(i, i)}"
        tracks.append(Track(label, store, a.url, ["-f", "avfoundation", "-i", f":{i}"]))
        print(f"Micro [{i}] {names.get(i, '?')} -> {label}", flush=True)
    session = None
    if not a.no_system:
        from catap import RecordingSession
        sysref = {}
        def on_buffer(buf):
            t = sysref.get("t")
            if t is None:
                f = buf.format
                sysref["t"] = t = Track("autres", store, a.url,
                    ["-f", "f32le" if f.is_float else "s16le", "-ar", str(int(f.sample_rate)),
                     "-ac", str(f.num_channels), "-i", "-"])
                tracks.append(t)
            t.feed(buf.data)
        session = RecordingSession.from_system_audio(on_buffer=on_buffer, mono=False)
        session.start()
        print("Capture son système + micro en cours. Ctrl+C pour arrêter.", flush=True)
    try:
        while True: time.sleep(1)
    except KeyboardInterrupt:
        pass
    finally:
        if session: session.stop()
        for t in tracks: t.close()

if __name__ == "__main__":
    main()
