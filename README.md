# Live Meeting Context

## The idea in one sentence

**What is said in a meeting is automatically available in your conversation with an AI assistant**, on top of everything that was already known before the meeting.

## In 10 seconds

*Mid-call. The client has just said: "We'd rather freeze the scope on the 15th."*

> **You:** Did they say that last time?
>
> **Assistant:** **No.** In the 12 Nov meeting and in Marc's email of 3 Dec, the freeze was **the 1st**. Today's date is **two weeks later**, and it moves delivery from 20 Jan to **3 Feb**. *(just now, 14:32)*

Five lines typed, one answer in seconds, nothing explained, nothing pasted: the assistant had the call in progress **and** everything known before it.

![The concept: an assistant that knows the context from before and during the meeting](architecture/diagrams/concept.png)

## The problem

An AI assistant knows nothing about the meeting in progress. To ask it anything, you have to explain the context first, which makes you drop out of the meeting. So you skip it, or put it off.

## The solution

The assistant **knows the natural context of the meeting**, without being told:

- **before**: the topic, the attendees, the client, the emails exchanged, everything known about the account;
- **during**: everything that has been said since the start, updated continuously.

You then ask it a question as you would ask someone who followed everything. It answers using that context, cites its sources, and says so when it doesn't know.

This is a building block, not a closed product: you start a session, and it benefits from all that context. It works for any kind of meeting; only what the assistant knows beforehand changes.

## The two key ideas

**1. It listens in parallel with the meeting, by any means, as long as it streams.** (In production this is `speakr-rec`, already installed on the team's Macs, which sends what it records.) The audio is captured next to the call, not inside it, so it works with **any meeting software**: Meet, Teams, Zoom, a phone call, an in-person meeting. No plugin, no integration with each vendor. How the sound is captured does not matter (the Mac's system sound plus microphone, a virtual sound card, a phone relay, a room microphone, a pendant). **The only constraint is that the audio arrives as a live stream**, so it can be transcribed while the meeting is still going on. Details in [`architecture/01-audio-capture.md`](architecture/01-audio-capture.md).

**2. A hook and an MCP server bring only what is new into the chat.** Before each message you send, a small hook asks a transcription server (exposed over MCP) "what was said since my last message?". The server remembers where each conversation stopped, so the assistant receives only the new part, tagged as meeting context and placed after your question. No duplicates, no repeated cost, and your question never gets drowned in a wall of transcript. If nothing was said, the message goes out unchanged.

![Sequence: the hook asks the server what is new before each message](architecture/diagrams/delta-delivery.png)

The full reasoning, the options considered and the comparison are in [`architecture/03-delta-delivery.md`](architecture/03-delta-delivery.md).

## A variant: the assistant that listens all the time

There are two ways to do this. They work differently and can be combined:

| | This project: the user initiates | Variant: the proactive assistant |
|---|---|---|
| Who triggers it? | The user asks a question | The assistant listens continuously and proposes suggestions on its own |
| Meeting context | Added at the moment of the question | Followed continuously, with no action from the user |
| What you get | An answer on demand | Suggestions in a separate chat window, as the meeting unfolds |
| Main risk | None, as long as you don't ask | Showing too many suggestions and getting ignored |

![Reactive and proactive: one shared foundation, two triggers](architecture/diagrams/reactive-vs-proactive.png)

Both rest on the same base: capture the meeting, turn it into text, link it to what was known before. The proactive variant comes on top, once the first one has proven itself. Details in `architecture/05-triggers-and-proactivity.md`.

## Try it

The live version runs in production: `speakr-rec` on the Mac streams the sound it is recording to a small server, which transcribes it with Mistral in real time (with the speakers told apart) and keeps the text for a month. The final recording goes to Speakr as before, which stays the one permanent record. Design and reasons: [`architecture/11-live-server.md`](architecture/11-live-server.md).

1. **Once**, create a personal Speakr API token with the **read** scope (Speakr → account settings → API tokens). In `~/.config/speakr-rec/config`, set `LIVE_TRANSCRIPTION=1` and `LIVE_TOKEN=<that token>`, and install `speakr-rec` again (`ai-augmented-company`, `deploy/speakr/mac-recorder/install.sh`). It needs macOS 14.2 or later, and nothing runs locally besides `speakr-rec`.
2. **Prepare** (optional). Write what is known before the meeting in `~/speakr-rec/context.md`. It is given once to each conversation.
3. **Start recording** with the usual `speakr-rec` key. Live transcription starts with it. Allow the microphone and system audio if macOS asks.
4. **Start Claude Code in live mode**, from any folder, with a session name:

   ```bash
   LIVE_SESSION=prep claude
   ```

   - The name is your place in the transcript, kept on the server: same name = same place, even after a restart; a new name starts over and gives the context again.
   - Without `LIVE_SESSION`, a `claude` session gets nothing: live mode is chosen per session, never global.
   - Each message then carries what was said since the previous one, with speakers ("moi", "autres 1", "autres 2"). Ask in plain words ("what did they agree on?", "summarize the last ten minutes").
   - One-time setup of the hook: in `~/.claude/settings.json`, under `hooks.UserPromptSubmit`, add the command `node <path to this repository>/src/hook.ts`. It stays silent without `LIVE_SESSION`.
   - Another Claude (claude.ai, etc.) reads the same meeting through the MCP connector `https://rest-mcp.unlockers.ai/live-transcription/mcp` (header `Authorization: Bearer <token>`): call `live-transcription_liveDelta` with a `session` name of your choice.
5. **Stop recording**. The audio goes to Speakr as usual; the live text stays 30 days, then disappears.
6. **Names the transcriber gets wrong**: add them to the shared vocabulary (`PUT /v1/vocabulary`, `{"Correct name": ["wrong variant"]}`; see [`server/README.md`](server/README.md)).

Only use it in meetings whose participants know they are transcribed. The audio goes through our server to Mistral and is never stored by us; the text is kept 30 days.

**Local mode** (no server, everything on the Mac with a local transcriber): `bin/meeting NAME`, then `claude` from this repository without `LIVE_TOKEN`. Steps and measurements: [`architecture/10-mvp-decisions.md`](architecture/10-mvp-decisions.md).

Making it easy for other people at Unlockers (installer, a plugin for the hook) is tracked in the issues.

## Ground rules

- **You ask the question, the assistant already has the context.**
- **It cites its sources**, so you can check in one click.
- **It admits when it doesn't know.**
- **Nobody is invited into the meeting.** No bot in the participant list: listening happens next to the call, not inside it.
- **One shared foundation for all meetings.**
- **Later, and in moderation**, the assistant may offer suggestions on its own. It never interrupts: suggestions appear in a separate chat window that only you see, nobody else in the meeting does, and it never speaks out loud. Most of the time it shows nothing.

## How we build it, step by step

1. **Record and transcribe our own meetings**, with the participants' knowledge. We then build on real material.
2. **Prepare a meeting automatically** from the calendar.
3. **Follow the meeting live** and let people ask the assistant questions.
4. **Let it offer things on its own**, when relevant.

## What already exists

Tools sold today provide live assistance, mostly for sales and customer support, based on situations planned in advance. I haven't found a tool that simply injects the meeting into the conversation you already have with your assistant, together with the context known beforehand. Details in `architecture/06-state-of-the-art.md`.

## Still to decide

- Will clients accept having their meetings transcribed by an AI?
- Who feeds the shared memory, and with what review?
- Which tool should run the assistant?

The full list is in `architecture/08-open-questions.md`.

## Going further

| File | Contents |
|---|---|
| `architecture/00-overview.md` | Diagram, components, the flow of a meeting, decisions to make |
| `architecture/01-audio-capture.md` | How to capture the meeting audio |
| `architecture/02-transcription.md` | How to turn audio into text in real time |
| `architecture/03-delta-delivery.md` | How to give the assistant only what is new, without drowning it |
| `architecture/04-session-preparation.md` | From the invitation to an assistant that is already informed |
| `architecture/05-triggers-and-proactivity.md` | When the assistant should offer a suggestion |
| `architecture/06-state-of-the-art.md` | Existing products, concrete cases, sources |
| `architecture/07-rights-and-privacy.md` | Consent, access rights, data |
| `architecture/08-open-questions.md` | What is still to settle, roadmap |
| `architecture/09-usage-examples.md` | Usage examples, kept apart |
| `architecture/10-mvp-decisions.md` | The first working version, all local: how to run it, choices and reasons |
| `architecture/11-live-server.md` | The version in production: live server, Mistral realtime, `speakr-rec`, choices and reasons |
| `server/` | The live server (code, tests, deployment) |
| `architecture/diagrams/` | Sources (`.mmd`) and images (`.png`) of the diagrams |
