# Live Meeting Context

**What is said in a meeting is available in your AI assistant's chat while the meeting is still going on**, on top of everything you already knew before it.

*Mid-call. The client has just said: "We'd rather freeze the scope on the 15th."*

> **You:** Did they say that last time?
>
> **Assistant:** **No.** In the 12 Nov meeting and in Marc's email of 3 Dec, the freeze was **the 1st**. The 15th is **two weeks later**: delivery slips from 20 Jan to **3 Feb**. *(said at 14:32)*

Six words typed, an answer in seconds, nothing explained, nothing pasted: the assistant had the call in progress **and** everything known before it.

## Works with any meeting

The sound is captured **next to the call, not inside it**: Meet, Teams, Zoom, a phone call on the loudspeaker, a meeting in a room. No bot in the participant list, no plugin, no integration with any vendor.

## What this repository is

A thin layer around three things:

- **[`speakr-rec`](https://github.com/unlockers-ai/ai-augmented-company/tree/main/deploy/speakr/mac-recorder)**, the recorder already on our Macs (system sound + microphones). A small extension streams what it records.
- **A live server** (`server/`): receives the audio, transcribes it in real time with the speakers told apart, keeps the text, and serves it through a REST API and MCP tools. It can run **locally or remotely**; ours is just one deployment, any server speaking the same API works (`LIVE_URL`).
- **A hook and an MCP endpoint** that bring only **what is new** into the chat, once per message. The server remembers where each conversation stopped.

![Sequence: the hook asks the server what is new before each message](architecture/diagrams/delta-delivery.png)

## Which assistant

The default is **Claude Code**, with a hook that adds the new text before each message. The adherence is minimal: one line in its settings, then a session name at launch. Any other assistant that supports MCP (Claude Desktop, claude.ai, ChatGPT, Copilot) can read the same meeting by asking the server for what is new: [`architecture/12-other-assistants-and-proactive.md`](architecture/12-other-assistants-and-proactive.md).

## Try it

```bash
speakr-rec start                          # 1. record the meeting (tell the participants)
LIVE_SESSION=acme-kickoff claude \
  "Context: read ~/clients/acme/CONTEXT.md first."   # 2. your assistant, with your own data
speakr-rec stop                           # 3. when the meeting ends
```

Then just ask: "what did they agree on?". Step 2 is where you give the session its power: point it at your history with this client or project (files, a folder, a link, or add it during the session). Details, install, configuration and examples: **[`docs/setup.md`](docs/setup.md)**.

## Ground rules

- You ask; the assistant already has the context, **cites its sources** and **admits when it doesn't know**.
- **Nobody is invited into the meeting.** Only use it where participants know they are transcribed ([`07-rights-and-privacy`](architecture/07-rights-and-privacy.md)).
- **Later, in moderation**, the assistant may suggest things on its own, in a separate window only you see ([`12`](architecture/12-other-assistants-and-proactive.md)).

## Going further

| File | Contents |
|---|---|
| `docs/setup.md` | Install, configuration, live mode, giving the session your data |
| `server/README.md` | The live server: API, deployment, settings |
| `architecture/00-overview.md` … `09` | Design: capture, transcription, delta delivery, preparation, proactivity, state of the art, privacy, open questions, usage examples |
| `architecture/10-mvp-decisions.md` | The first, all-local version, with measurements |
| `architecture/11-live-server.md` | The live server: choices and reasons |
| `architecture/12-other-assistants-and-proactive.md` | Other assistants; listening continuously |
