#!/usr/bin/env -S uv run --script
# /// script
# requires-python = ">=3.11"
# dependencies = ["catap", "websockets"]
# ///
"""Capture: system sound (catap) + microphones (PortAudio, mic.py) -> voxmlx-serve -> transcript.jsonl

Independent tracks, so the speaker is known without diarization:
  "moi"    = every microphone (the user changes mic often: MacBook, AirPods, iPhone...)
  "autres" = everything the Mac plays (the other people on the call)
Microphones are watched while the meeting runs: one that appears is opened, one that
disappears or freezes is closed or restarted. A health line is printed every minute.

Usage: capture.py NAME [--mics all|NAME,NAME] [--list-mics] [--url ws://127.0.0.1:8765/v1/realtime]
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
    def write(self, speaker: str, text: str, track: str | None = None):
        text = text.strip()
        for rx, good in self.vocab: text = rx.sub(good, text)
        if not text: return
        now = time.time()
        rec = {"ts": round(now - self.t0, 1), "at": datetime.fromtimestamp(now).isoformat(timespec="seconds"),
               "speaker": speaker, "track": track or speaker, "text": text}
        with self.lock:
            self.f.write(json.dumps(rec, ensure_ascii=False) + "\n")

class Track:
    """One process that outputs 16 kHz mono s16 PCM on stdout -> websocket -> segments."""
    def __init__(self, speaker, store, url, cmd, name=None, stdin=False):
        self.speaker, self.store, self.url = speaker, store, url
        self.name = name or speaker
        self.started, self.last_data, self.sent_s = time.time(), time.time(), 0.0
        self.ff = subprocess.Popen(cmd, stdin=subprocess.PIPE if stdin else None, stdout=subprocess.PIPE)
        self.failed = False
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
        try:
            while not self.stop:
                chunk = self.ff.stdout.read(3200)  # 100 ms
                if not chunk: break
                self.last_data, self.sent_s = time.time(), self.sent_s + len(chunk) / 32000
                self.ws.send(json.dumps({"type": "input_audio_buffer.append",
                                         "audio": base64.b64encode(chunk).decode()}))
        except Exception as e:
            if not self.stop: print(f"[{self.name}] envoi interrompu: {e}", file=sys.stderr, flush=True)
        self.failed = not self.stop  # the supervisor restarts a track that died by itself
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
        self.store.write(self.speaker, b, self.name)
        if b.strip(): print(f"{self.speaker:7}| {b.strip()}", flush=True)
    def dead(self, stall=8.0):
        """ffmpeg exited, or no audio at all for `stall` seconds (a mic that vanished freezes)."""
        return self.failed or self.ff.poll() is not None or time.time() - self.last_data > stall
    def close(self):
        self.stop = True
        try: self.ff.stdin.close()
        except Exception: pass
        self.ff.terminate(); self.flush()
        try: self.ws.close()
        except Exception: pass

SKIP_VIRTUAL = ("teams audio", "aggregate", "blackhole", "loopback", "zoom", "multi-output", "iphone")  # iPhone (Continuity) mic: out of scope, name it in --mics to force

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
    ap.add_argument("--mics", default="all", help='"all" (default): every physical input, followed live as devices come and go; '
                    'or device names separated by commas, e.g. "MacBook Pro Microphone" (see --list-mics)')
    ap.add_argument("--list-mics", action="store_true")
    ap.add_argument("--url", default="ws://127.0.0.1:8765/v1/realtime")
    ap.add_argument("--no-system", action="store_true", help="micro seul (test)")
    a = ap.parse_args()
    available = list_mics()
    if a.list_mics:
        for _, n in available: print(n)
        return
    folder = HOME / "meetings" / f"{datetime.now():%Y-%m-%d_%H%M}_{a.name}"
    folder.mkdir(parents=True, exist_ok=True)
    (HOME / "current").write_text(str(folder))
    store = Store(folder)
    print(f"Réunion: {folder}", flush=True)

    tracks, mic_tracks = [], {}   # mic_tracks: device name -> Track

    def open_mic(name, ident):
        try:
            t = Track("moi", store, a.url, [str(Path(__file__).with_name("mic.py")), name], name=f"micro {name}")
        except Exception as e:
            print(f"Micro {name}: ouverture impossible ({e})", file=sys.stderr, flush=True); return
        mic_tracks[name] = t; tracks.append(t)
        print(f"Micro ouvert: {name}", flush=True)

    def drop_mic(name, why):
        t = mic_tracks.pop(name, None)
        if t:
            t.close(); tracks.remove(t); print(f"Micro fermé: {name} ({why})", flush=True)

    def sync_mics():
        if a.mics == "all":
            now = {n: i for i, n in list_mics()}
            for n in list(mic_tracks):
                if n not in now: drop_mic(n, "débranché")
                elif mic_tracks[n].dead(): drop_mic(n, "figé, redémarrage")
            for n, i in now.items():
                if n not in mic_tracks: open_mic(n, i)
        else:  # fixed choice by name (see --list-mics), restarted only if frozen
            for n in a.mics.split(","):
                t = mic_tracks.get(n)
                if t is None or t.dead(): drop_mic(n, "figé, redémarrage"); open_mic(n, n)

    sysstat = {"buffers": 0, "seconds": 0.0, "loud": 0.0}
    session = None
    if not a.no_system:
        from catap import RecordingSession
        sysref = {}
        def on_buffer(buf):
            t = sysref.get("t")
            if t is None:
                f = buf.format
                sysref["t"] = t = Track("autres", store, a.url,
                    ["ffmpeg", "-loglevel", "error", "-f", "f32le" if f.is_float else "s16le", "-ar", str(int(f.sample_rate)),
                     "-ac", str(f.num_channels), "-i", "-", "-ac", "1", "-ar", "16000", "-f", "s16le", "-"], stdin=True)
                tracks.append(t)
            t.feed(buf.data)
            d = buf.frame_count / buf.format.sample_rate
            sysstat["buffers"] += 1; sysstat["seconds"] += d
            if any(buf.data): sysstat["loud"] += d
        session = RecordingSession.from_system_audio(on_buffer=on_buffer, mono=False)
        session.start()
        print("Capture son système + micro en cours. Ctrl+C pour arrêter.", flush=True)
    last_health = time.time()
    try:
        sync_mics()
        while True:
            time.sleep(4)
            sync_mics()
            if time.time() - last_health >= 60:
                last_health = time.time()
                parts = [f"{n.removeprefix('micro ')}: {t.sent_s:.0f}s/{time.time() - t.started:.0f}s" for n, t in mic_tracks.items()]
                if not a.no_system:
                    parts.append(f"son système: {sysstat['seconds']:.0f}s reçues dont {sysstat['loud']:.0f}s non silencieuses")
                print("[santé] " + " | ".join(parts), file=sys.stderr, flush=True)
    except KeyboardInterrupt:
        pass
    finally:
        if session: session.stop()
        for t in tracks: t.close()

if __name__ == "__main__":
    main()
