# Setup

Everything you need to run it. The pieces are described in the [README](../README.md); design and reasons in [`architecture/11-live-server.md`](../architecture/11-live-server.md).

## What you need

1. **A recorder on the Mac**: [`speakr-rec`](https://github.com/unlockers-ai/ai-augmented-company/tree/main/deploy/speakr/mac-recorder) (macOS 14.2+). Install or update it once: `./install.sh` in that folder. The update adds the live streaming part (`speakr-live`) and a microphone capture that loses no audio. Nothing else runs on your Mac.
2. **A live server** speaking this repository's API (`server/openapi.json`). Ours is `https://live-transcription.unlockers.ai`; to use another one, set `LIVE_URL`. To host your own: [`server/README.md`](../server/README.md). Its audio goes to Mistral realtime transcription, and it identifies users by their Speakr API token.
3. **A token**: a personal Speakr API token with the **read** scope (Speakr → account → API tokens). The shared `upload` token of `speakr-rec` cannot identify a person.

In `~/.config/speakr-rec/config`:

```
LIVE_TRANSCRIPTION=1
LIVE_TOKEN=<your read token>
# LIVE_URL=https://your-server     (default: ours)
```

## Each meeting

1. Optional: write what is known in `~/speakr-rec/context.md` (given once to each conversation).
2. `speakr-rec start` (or the Micro key). Tell the participants. Allow microphone and system audio if macOS asks.
3. Open your assistant in live mode (below) and ask.
4. `speakr-rec stop`: the audio goes to Speakr as usual; the live text stays 30 days.

## Claude Code, in live mode

```bash
LIVE_SESSION=acme-kickoff claude
```

- The name is your place in the transcript, kept on the server: same name = same place, even after a restart; a new name starts over and gives the context again. Without `LIVE_SESSION`, nothing is injected: it is chosen per session, never global.
- One-time hook setup: in `~/.claude/settings.json`, under `hooks.UserPromptSubmit`, add the command `node <path to this repository>/src/hook.ts`. It is silent without `LIVE_SESSION`.
- Each message then carries what was said since the previous one, with speakers ("moi" = your microphone, "autres 1", "autres 2" = voices on the call).

### Give the session your own data

The meeting is half the context; your history with this client is the other half. Point the session at it, when you start or along the way:

```bash
# at launch: an instruction plus the files that hold the history
LIVE_SESSION=acme-kickoff claude "Context: read ~/clients/acme/CONTEXT.md and the folder ~/clients/acme/meetings/ first. Then follow the live meeting."

# or launch from the client's own folder, which already has its CLAUDE.md
cd ~/clients/acme && LIVE_SESSION=acme-kickoff claude
```

During the session, just say "also read <path or link>" (a file, a folder, a shared document link, or a connector such as your mail, drive or the Speakr transcripts of past meetings). Example:

> **You:** Read ~/clients/acme/CONTEXT.md and search Speakr for our earlier meetings with Acme.
> *(later, mid-call)* **You:** Did they say that last time?

## Any other assistant (through MCP)

Connect the MCP endpoint of the server (ours: `https://rest-mcp.unlockers.ai/live-transcription/mcp`, header `Authorization: Bearer <token>`) and ask the assistant to call `live-transcription_liveDelta` with a `session` name of your choice: it returns only what is new since the last call. See [`architecture/12-other-assistants-and-proactive.md`](../architecture/12-other-assistants-and-proactive.md).

## Details

- **Names the transcriber gets wrong**: shared vocabulary, `PUT /v1/vocabulary` with `{"Correct name": ["wrong variant"]}`.
- **Local mode** (no server, local transcriber on the Mac): `bin/meeting NAME`, then `claude` from this repository without `LIVE_TOKEN`. See [`architecture/10-mvp-decisions.md`](../architecture/10-mvp-decisions.md).
- **Consent**: only use it in meetings whose participants know they are transcribed. Audio is relayed to Mistral, never stored by the server; text is kept 30 days. See [`architecture/07-rights-and-privacy.md`](../architecture/07-rights-and-privacy.md).
