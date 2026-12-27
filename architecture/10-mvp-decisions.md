# 10 · MVP: what was built, what was chosen, and why

> **Superseded for normal use** by the live server ([`11-live-server.md`](11-live-server.md)). Kept as the local mode and for the measurements in it (microphone capture, echo filter, first real meeting).

First working version (step A of the roadmap): the user asks, the assistant answers with the live meeting in context. Everything runs on the Mac, nothing leaves it.

## How to use it

1. **Before** (optional): copy `architecture/context-template.md` to `~/.live-meeting/meetings/<meeting>/context.md` once the meeting folder exists, or just launch and create it right after. It is injected once, at the first message of each session.
2. **Terminal 1**: `bin/meeting NAME`. Starts the local transcriber if needed, then captures the system sound and **every physical microphone** (default; `--list-mics` shows them, `--mics "NAME,NAME"` restricts). Mics plugged in during the meeting (AirPods) are picked up. Use headphones. A `[santé]` line is printed every minute (audio received per mic, system sound received).
3. **Terminal 2**: `claude` from this repository. Ask your questions as usual. Approve the `live-meeting` MCP server the first time.
4. **End**: Ctrl+C in terminal 1. The transcript stays in `~/.live-meeting/meetings/<date>_<NAME>/transcript.jsonl`.

Names that the transcriber distorts: add `"Correct name": ["bad variant", …]` to `~/.live-meeting/vocab.json` (read at capture start).

## Components as built

| Component | File | Notes |
|---|---|---|
| Capture + transcription | `capture/capture.py`, `capture/mic.py` | System sound via `catap` (Core Audio process tap, resampled by `ffmpeg`); each microphone via PortAudio in its own small process (`mic.py`); each track has its own WebSocket to `voxmlx-serve`. Mics are watched every 4 s: new ones opened, vanished ones closed, frozen ones restarted. |
| Store | `~/.live-meeting/meetings/…/transcript.jsonl` | One JSON line per segment: `ts` (s since start), `at`, `speaker`, `text`. |
| Delta + cursor | `src/store.ts` | Cursor per Claude Code session, kept in `cursors.json` next to the transcript. |
| Hook | `src/hook.ts` | `UserPromptSubmit`; adds a tagged block, silent when nothing is new. |
| MCP server | `src/mcp-server.ts` | `meeting_status`, `meeting_read` (range, last N min, all), `meeting_search`. |

## Decisions and reasons

| # | Decision | Why | Alternative left aside |
|---|---|---|---|
| 1 | Transcription with **`voxmlx-serve`** (Voxtral Realtime, local) | Already installed with its model, no API key, no cost, audio never leaves the Mac (helps the client-consent question). Measured: 40 s of French in about 8 s, first words after about 4.5 s. | Cloud Voxtral, Deepgram, AssemblyAI: better latency perhaps, but account, key, data leaves the Mac. Revisit if quality on real meetings is insufficient. |
| 2 | Capture with **`catap`** | Taps the system output directly: no virtual sound card, no Audio MIDI setup, works with any meeting app. Streams through a callback, so the "must be a live stream" constraint holds. | BlackHole (install and configuration needed). |
| 3 | **Two kinds of tracks**: every microphone = `moi`, system sound = `autres` | Gives "who speaks" at the level the README asks for, without diarization. All mics are `moi` because the user switches between his own devices (MacBook, AirPods); the per-mic name is kept in the `track` field. | Single mixed track plus diarization (heavier, less reliable). |
| 4 | **Hook reads the transcript file directly**; the MCP server serves on-demand detail | The hook runs before every message: a daemon or a round trip to a server would add latency and a failure point. A file read is instant and deterministic. The cursor is still per session and persistent, as `03-delta-delivery.md` requires. This deviates from the "server keeps the cursor" wording: the cursor lives in a file both sides can read. | Hook calling the MCP server (needs a long-lived process). |
| 5 | Hook injects at most **1200 words**; older words of the delta stay reachable with `meeting_read` | Keeps the question readable after a long silence from the user. | Always inject everything. |
| 6 | Block is **tagged as reference material** and states the speaker convention | Section 03: the question stays the request; the transcript is never an instruction. | None. |
| 7 | **Echo filter at read time**: a `moi` segment that repeats an `autres` segment (≥ 60 % of words, ±8 s) is dropped | Without headphones the microphone hears the speakers. Read time keeps the raw file intact for debugging. Best effort: use headphones. | Acoustic echo cancellation (not available in this chain). |
| 8 | **Vocabulary file** applied at write time | Section 02: names get distorted (measured: "Ocsin" became "Oxin", "Hortis" became "Horty"). | Post-hoc correction at read time (then raw and corrected differ per reader). |
| 9 | Segments close on end-of-sentence punctuation, 3 s of silence, or 220 characters | `voxmlx-serve` streams token by token; the cursor needs stable units. | Fixed time windows. |
| 10 | A meeting is **"live"** only if its transcript changed in the last 15 min | Prevents a stale transcript from leaking into unrelated Claude Code sessions. | Explicit start/stop command. |
| 11 | Hook and MCP configured **at project level** (`.claude/settings.json`, `.mcp.json`), not globally | No change to the user's global configuration. Run `claude` from this repository during meetings. | Global hook: works from any folder, but touches `~/.claude/settings.json`. |
| 12 | The hook **never blocks** a message: any error leads to exit 0 with no output | A broken hook must not stop the user working. | None. |
| 13 | **All microphones by default**, followed live | The user changes mic during the day. Choosing one up front fails silently when the device changes mid-meeting. The echo filter works per track: when two tracks hear the same speech only one copy is kept (`autres` wins, between mics the longer text wins). | One mic chosen at start (missed words after a switch). |
| 14 | **PortAudio (`mic.py`) instead of ffmpeg/avfoundation** for microphones | Measured on a continuous tone: ffmpeg lost about 100 ms of every second (11 % of the audio, in regular gaps), PortAudio lost nothing (20.00 s for 20 s, 0 gap in 200 windows). One process per mic, so each starts with a fresh device list (hot plug). | ffmpeg (simpler, but loses audio). |

## Verified

- Capture of system sound and microphone, streamed, transcribed in French, written to the store (spoken test sentence, both tracks).
- Unit tests (`npm test`): per-session cursors, nothing-new case, peek, echo filter.
- MCP server answers over stdio.
- End to end with Claude Code (`claude -p`): the answer cited the delivery date with its timestamp.

## Not verified yet, to watch during the first real meeting

- Quality on real conversation: several speakers on one side are all `autres`; overlapping speech; proper nouns beyond the vocabulary file.
- Extra microphones: each added mic adds a transcription stream. The iPhone (Continuity) mic is out of scope and skipped by default. Mic level is low (peak around -38 dBFS for a loudspeaker at a distance); no gain control yet.
- Load: two transcription streams on the Mac while a video call runs (CPU/GPU, fan, call quality).
- Long meetings: the transcript is never summarized; fine for about an hour (see `03`), no rolling summary yet.
- Sleep: the system-sound tap may need a restart of `bin/meeting`. Headphone changes are handled for microphones, not yet for the system tap (the tap follows processes, so it should survive, not verified).
- No prompt-caching measurement yet.

## First real meeting (2026-12-23)

Findings from the transcript and the transcriber log, no content kept here:

- The microphone captured the whole session (about 110 segments, about 12 minutes). It was a phone call heard through the Mac's microphone, so the `autres` track stayed empty as expected and every voice, the user's and the caller's, is labelled `moi`. In this setup the label does not tell who speaks; a phone call needs the Twilio relay (`01-audio-capture.md`, option D) or a call placed from the Mac to get separate tracks. The health line shows how many seconds of system sound arrive, to tell these cases apart at once.
- About 11 % of the microphone audio never reached the transcriber (the server measured 14.2 kHz received instead of 16 kHz). Cause found afterwards: ffmpeg/avfoundation drops audio (decision 14). Fixed by moving to PortAudio.
- About 1 segment in 9 ends with an ellipsis because a 3 s pause closed a sentence in the middle: harmless for reading, no change.
- Proper nouns are the weak point (a tool name heard as another word, a first name distorted): the vocabulary file is the lever, to be fed after each meeting.

## Known limit: no speaker separation

`voxmlx-serve` returns text without speakers. The speaker is the track (`moi` = microphones, `autres` = call audio), so several voices on one track (phone call, room, several remote participants) are not told apart. Tracked in issue #1.

## Not in this version

Calendar-driven preparation (context file is written by hand), proactive suggestions, writing into the shared memory, end-of-meeting summary, per-person speaker names.
