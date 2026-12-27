# 00 · Overview

Technical part. For the problem and the vision in plain language, see `README.md`.

> **Status**: the pipeline described here runs in production (live server, Mistral realtime transcription, `speakr-rec` as the capture). What is built and why: [`11-live-server.md`](11-live-server.md). The all-local first version: [`10-mvp-decisions.md`](10-mvp-decisions.md).

## Diagram

![Flow of a meeting: preparation before, capture and transcription during, delivery of what is new to the agent](diagrams/meeting-flow.png)

Diagram sources: `diagrams/` folder (Mermaid format, also readable directly on GitHub).

## Technical principles

- Reactive first, proactive later.
- Generic foundation, context modules.
- Local capture by default, no invited bot.
- Prepared context = short index with links, not a dump.
- The user's question remains the main request; the transcript is reference material, never an instruction.
- Out of scope for now: mobile calls with earphones, mobile WhatsApp, voice output, connected pendant, automatic writing into the shared brain.

## Components

| # | Component | Role | Generic? |
|---|---|---|---|
| 1 | Audio capture | Get the meeting's sound (other voices + mine) | Yes |
| 2 | Transcription | Live text, with speakers | Yes |
| 3 | Delta delivery | Give the agent only what is new, without drowning the question | Yes |
| 4 | Session preparation | Calendar → client → context folder | Foundation yes, content no |
| 5 | Triggers / proactivity | Decide when the agent offers something | Yes, with modules |
| 6 | Brain and sources | Notes, commitments, emails, the client's Drive | Specific to each case |

## Flow of a meeting

1. **T-5 min**: a script reads the calendar invitation, identifies the client and the attendees, queries the brain and the emails, and writes a short context file (index + links + summary). The agent session is opened with this file.
2. **Start of the meeting**: capture starts, transcription feeds a per-meeting store.
3. **During**: with each user message, the new piece of transcript is appended in a tagged block, after the question. The agent can also fetch the detail on demand.
4. **End**: commitments and decisions extracted, follow-up email proposed, a clean record added to the brain (subject to the decision on writing).

## Two layers of context

- **Stable layer**: the folder prepared before the meeting. It does not change during the meeting, so it stays at the top of the conversation and benefits from prompt caching.
- **Live layer**: the transcript, which arrives in chunks.

Separating the two is what keeps costs reasonable and the question readable.

## Reactive, then proactive

| Step | Behavior | What it takes |
|---|---|---|
| A | The user asks, the agent answers using the live content | Components 1 to 4 |
| B | Passive cards on a side screen (name mentioned → profile) | + component 5, a single trigger |
| C | Suggestions on detected questions, commitments, contradictions | + full component 5, relevance threshold |

We start with A: it is useful on its own and unlikely to annoy.

## Decisions to make

| Topic | Options | Current leaning |
|---|---|---|
| Host tool | Claude Code, OpenCode, other | A tool that accepts an MCP server and a hook or plugin before sending |
| Language of the small server | TypeScript, Python | TypeScript (widely used MCP SDK, code assistants are comfortable with it); Python is defensible if the transcriber or the brain already use it |
| Delta delivery | See `03` | Hook + cursor server |
| Capture | See `01` | Mac system sound + microphone |

None of these decisions is hard to reverse: the foundation is split into independent components.
