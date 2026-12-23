#!/usr/bin/env -S uv run --script
# /// script
# requires-python = ">=3.11"
# dependencies = ["sounddevice"]
# ///
"""One microphone -> raw PCM16 mono 16 kHz on stdout. Usage: mic.py "<exact device name>"

Why not ffmpeg/avfoundation: it drops ~100 ms of every second of microphone audio (measured on a
continuous tone: 11 % missing). PortAudio loses nothing. One process per mic, so each starts with a
fresh device list: a mic plugged in during the meeting (AirPods, iPhone) is found.
"""
import sys
import sounddevice as sd

name = sys.argv[1]
dev = next((i for i, d in enumerate(sd.query_devices()) if d["max_input_channels"] > 0 and d["name"] == name), None)
if dev is None:
    sys.exit(f"microphone not found: {name}")
out = sys.stdout.buffer

def on_audio(indata, frames, time_info, status):
    try:
        out.write(bytes(indata)); out.flush()
    except BrokenPipeError:
        raise sd.CallbackAbort

with sd.RawInputStream(device=dev, channels=1, samplerate=16000, dtype="int16", blocksize=1600, callback=on_audio):
    while True:
        sd.sleep(1000)
