# 11 · The live server: what runs in production, and why

This replaces the local-only pipeline of [`10-mvp-decisions.md`](10-mvp-decisions.md) as the way to use the project. The local pipeline still works (see "Local mode" below) and is what the first real meeting used.

## The picture

```
 Mac (speakr-rec)                     live-transcription.unlockers.ai                 Mistral
 ┌──────────────────────┐   PCM16     ┌──────────────────────────────┐   PCM16   ┌────────────────────┐
 │ system sound (catap) │──16 kHz───▶ │ relay  ──▶ gate ──▶ segmenter│──────────▶│ realtime           │
 │ microphone           │  WebSocket  │   ▲                    │     │◀──text────│ transcription      │
 │ speakr-live (sidecar)│             │   └─ audio never stored│     │ + speakers│ (diarize, vocab)   │
 └──────────┬───────────┘             │                        ▼     │           └────────────────────┘
            │ at the end              │              SQLite: text only, 30 days
            ▼                         │   REST API ◀── hook (Claude Code) : what is new since my last message
   Speakr: the audio, transcribed     │      ▲
   again, with speakers, summary      │      └──── rest-mcp.unlockers.ai/live-transcription/mcp (tools for any Claude)
```

Three stores of different kinds, no duplicate of the same thing:

| What | Where | For how long |
|---|---|---|
| The audio and the final transcript, summary, speakers | **Speakr** (uploaded by `speakr-rec`, as before) | Permanent: the one record |
| The text of a meeting while it is running, and for a month after | **Live server** (SQLite) | 30 days after the last activity |
| The audio in transit | Nowhere: relayed to Mistral and dropped | Never written to disk |

## Components

| Component | Where | Role |
|---|---|---|
| `server/` | this repository, deployed to the unlockers server (`server/deploy.sh`) | The live server: REST API, audio WebSocket, relay to Mistral, store. See `server/README.md`. |
| `speakr-live` | `deploy/speakr/mac-recorder/` in `ai-augmented-company` | Sidecar of `speakr-rec`. Reads the files that `speakr-rec` is already writing and sends them to the server. Off by default (`LIVE_TRANSCRIPTION=1`). |
| `src/hook.ts` | this repository | Claude Code hook: asks the server what is new for this session, adds it after the user's message. |
| rest-mcp route | `deploy/rest-mcp/` in `ai-augmented-company` | The server's REST API as MCP tools, with the existing gateway. |
| Caddy route | `unlockers-infra` | `live-transcription.unlockers.ai`. |

## Decisions and reasons

| # | Decision | Why | Left aside |
|---|---|---|---|
| 1 | **Mistral realtime transcription** (model `voxtral-mini-transcribe-realtime-3`), not the local engine | No local engine available on the target Macs; Mistral already transcribes everything in Speakr. And it brings **speakers** (`diarize`) and a **vocabulary** (`context_bias`): measured on a two-voice test, speakers were told apart correctly with the first words about 1.5 s after speech. | Local Voxtral on every Mac (Apple silicon only, heavy while on a call). |
| 2 | **The audio goes through our server**, which relays to Mistral | The Mistral key stays on the server; the client stays thin (it only sends audio); the transcriber can change without touching any Mac; gating and cost caps live in one place. The server never stores audio, so there is no retention question for audio. | The Mac talking to Mistral directly with short-lived tokens (key handling on each Mac, more client code). |
| 3 | **One thing on the laptop: `speakr-rec`**, extended by a sidecar that **reads the files it already writes** | A second capture would double the load of a Mac that is already on a call, and a second microphone reader. The sidecar changes nothing in how the recording is made or uploaded: if it fails, nothing is lost. | A separate capture agent (the first prototype in this repository). |
| 4 | **Audio is not sent to Speakr live**; the final audio goes to Speakr as before | Speakr has no live transcription yet (its maintainer is building a near-live version, see the upstream discussion). Speakr keeps being the permanent record, with its own transcription and speakers. | Streaming into Speakr's recording sessions (they only transcribe at the end). |
| 5 | **Identity = the Speakr API token** (read scope), checked against Speakr | No new accounts or passwords. Meetings belong to the Speakr user; nobody else can read them. Nothing about the token is stored. The shared "upload" token of `speakr-rec` cannot identify a person, so each user needs their own read token (`LIVE_TOKEN`). | A separate login. |
| 6 | **Cleanup when the server wakes up**, no scheduler | Each time a meeting or an audio connection is opened, the server removes meetings idle for more than 30 days (at most once an hour), like `git gc --auto`. If nobody uses the server for months, old text stays until the next use. | A cron job. |
| 7 | **The cursor is on the server**, per Claude session | Two conversations never steal each other's delta, and "give me everything again" is one call (`after=0`). The hook only needs the session id. | A cursor file on each Mac. |
| 8 | **REST first, MCP generated** by the existing gateway | One API to maintain. The gateway turns the chosen operations into tools. Only the read operations and the delta are exposed. | A hand-written MCP server. |
| 9 | **Audio gate on the server**: chunks quieter than a threshold are not sent to Mistral (with a 3 s tail after speech) | The bill is per audio second. The call-audio track is digital silence most of the time. | Sending everything. |
| 10 | **Cap**: 2 hours of audio per track and meeting | A forgotten recording cannot run up a bill. | No limit. |
| 11 | **The text is stored as segments with the speaker**: `track` (`moi` = microphone, `autres` = call audio) plus `speaker` (the diarized voice within that track) | A phone call on speaker or a room puts several voices on one track; Mistral separates them. Labels like `autres 2` are per track and per session, not names. | Names: they need voice references (the API supports `speaker_references`; not used yet). |
| 12 | **Echoes are removed at read time** (a microphone hears the loudspeakers) | The stored text stays raw; what is shown is clean. | Removing at write time. |
| 13 | **Shared vocabulary on the server** (`/v1/vocabulary`), used both as Mistral context bias and as a rewrite of known wrong variants | One list for the team; it fixed "Oxin"/"Horty" into the right names in tests. | One file per Mac. |
| 14 | **The server is in this repository**, deployed with an rsync + `docker compose` script like the other apps | It shares the tests and the design documents with the rest of the project. | Putting it in `ai-augmented-company`. |

## What was verified

- The Mistral realtime protocol (session, `diarize`, `context_bias`, segments with `speaker_id`) against the real service.
- The server end to end with a faked Mistral and a faked Speakr (8 tests): isolation between users, one cursor per session, vocabulary, the audio gate, the cleanup.
- Production: `https://live-transcription.unlockers.ai` answers; audio through the sidecar from files written by `catap` and `ffmpeg`, two voices separated, the microphone's copy of the loudspeakers removed; the hook reads it; the MCP tools list and answer through `rest-mcp`.

## Not verified yet

- A real meeting through the real `speakr-rec` (start, stop, upload) with `LIVE_TRANSCRIPTION=1`. The sidecar was driven with files from `catap` and `ffmpeg` in a scratch folder.
- Speaker separation on real, overlapping, accented voices. The test used two synthetic voices.
- The price per audio minute and the monthly cost. The gate and the cap limit it; the real figure needs to be read on the Mistral account.
- Behaviour when the Mac changes network, sleeps, or when Mistral drops the connection for a long time (the server reconnects and buffers about 10 s).
- Numbers and proper names are the weak spot of the transcription ("12 000 euros" was heard as "80 000 000" in a test).

## Local mode (still there)

Without a token, the hook reads `~/.live-meeting` and `capture/capture.py` + `voxmlx-serve` transcribe on the Mac, as described in `10-mvp-decisions.md`. It is useful offline and for tests, and it needs no server.

## Next

- A Claude Code plugin so the hook works from any folder (today it only works when `claude` runs from this repository), and an installer for colleagues (issue #1).
- Speakr is adding near-live transcription itself. When it is released, compare it with this server: ours answers in seconds and has speakers during the meeting. The REST API here is shaped like theirs on purpose (cursor, start time per segment), so one can replace the other.
