# live-transcription server

Live meeting text for Claude and for people: the Mac streams audio, this server relays it to Mistral realtime transcription, keeps the text (speakers included), and serves it through a REST API with one cursor per conversation. Design and reasons: [`../architecture/11-live-server.md`](../architecture/11-live-server.md).

Production: https://live-transcription.unlockers.ai. Spec: `/openapi.json`. MCP tools: `https://rest-mcp.unlockers.ai/live-transcription/mcp`.

## Use it

- **Credential**: a personal Speakr API token with the **read** scope (Speakr → account settings → API tokens). The shared "upload" token of `speakr-rec` cannot identify a person and is refused with a message that says so.
- **Mac**: in `~/.config/speakr-rec/config`, set `LIVE_TRANSCRIPTION=1` and `LIVE_TOKEN=<the read token>`, then reinstall `speakr-rec`. Recordings then also stream to the server.
- **Claude Code**: run it from this repository; the hook adds what is new to each message. With the same `LIVE_TOKEN`.
- **Any Claude**: add the MCP connector `https://rest-mcp.unlockers.ai/live-transcription/mcp` with the header `Authorization: Bearer <token>`, and ask it to call `live-transcription_liveDelta` with a session id.

## API (see `openapi.json`)

| | |
|---|---|
| `POST /v1/meetings` | start a meeting (optional `title`, `context`) |
| `WS /v1/meetings/{id}/audio?track=moi\|autres` | binary frames, 16 kHz mono PCM16; text messages from the server are status only |
| `GET /v1/live` | the caller's meeting being transcribed right now |
| `POST /v1/live/delta` `{session}` | what is new for this session; the first call also returns the context |
| `GET /v1/meetings/{id}/segments?after=0` | the transcript; `next_cursor` for the next call |
| `GET /v1/meetings/{id}/search?q=` | where something was said |
| `POST /v1/meetings/{id}/end`, `DELETE /v1/meetings/{id}` | finish, delete |
| `GET/PUT /v1/vocabulary` | shared names: `{"Correct": ["wrong variant", …]}` |

## Operate

```bash
./deploy.sh              # sync, build, start (needs ssh access to the unlockers server)
./deploy.sh logs
./deploy.sh copy-key     # first deploy: copy the Mistral key already on the server (workspace-mcp) into this app's .env
./deploy.sh key < file   # or give another key on stdin
```

Settings (environment, defaults in `compose.yaml` and `src/config.ts`): `RETENTION_DAYS` (30), `MAX_AUDIO_SECONDS_PER_TRACK` (10800), `GATE_RMS` (25), `GATE_HANGOVER_MS` (3000), `MISTRAL_REALTIME_MODEL`, `LANGUAGE` (fr). The key lives only in `.env` on the server (mode 600).

Data: SQLite in the `live-transcription_data` volume. Text only, never audio. Old meetings are removed when the server wakes for new work, at most once an hour.

## Develop

```bash
npm install && npm test        # node 24, no build step (types are stripped)
MISTRAL_API_KEY=… DATA_DIR=./data node src/main.ts
```
