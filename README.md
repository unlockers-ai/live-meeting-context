# Live Meeting Context

## The idea in one sentence

**What is said in a meeting is automatically available in your conversation with an AI assistant**, on top of everything that was already known before the meeting.

For example, in the middle of a client call, you type in the chat:

> **You:** "Did we already cover this in a previous meeting?"

The assistant answers with the *entire current meeting* already in context: what was said five minutes ago, who said it, and what the earlier meetings and emails with this client say. You explain nothing, you paste nothing, and you never leave the call.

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

**1. It listens in parallel with the meeting, by any means, as long as it streams.** The audio is captured next to the call, not inside it, so it works with **any meeting software**: Meet, Teams, Zoom, a phone call, an in-person meeting. No plugin, no integration with each vendor. How the sound is captured does not matter (the Mac's system sound plus microphone, a virtual sound card, a phone relay, a room microphone, a pendant). **The only constraint is that the audio arrives as a live stream**, so it can be transcribed while the meeting is still going on. Details in [`architecture/01-audio-capture.md`](architecture/01-audio-capture.md).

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

A first working version runs locally on a Mac (macOS 14.2 or later, Apple silicon). It needs `uv`, `node` 24 or later, `ffmpeg`, the `claude` CLI, and two tools installed with `uv tool`: [`catap`](https://pypi.org/project/catap/) (captures the system sound) and `voxmlx` (local Voxtral transcription, model downloaded on first use). Everything stays on the machine.

1. **Prepare** (optional). Put what is known before the meeting in `context.md` inside the meeting folder (template: [`architecture/context-template.md`](architecture/context-template.md)). It is injected once, at your first message.
2. **Terminal 1, start listening**: `bin/meeting NAME`. It starts the local transcriber if needed, then captures the system sound and **every microphone** (MacBook, AirPods, iPhone; a mic plugged in later is picked up). Use headphones. Allow the microphone and system audio if macOS asks. A `[santé]` line each minute tells you how much audio arrives.
3. **Terminal 2, ask questions**: run `claude` from this repository. Approve the `live-meeting` MCP server the first time. Ask as usual: what was said since your last message is added automatically.
4. **Stop**: Ctrl+C in terminal 1. The transcript stays in `~/.live-meeting/meetings/<date>_<NAME>/transcript.jsonl`.
5. **Names the transcriber gets wrong**: add `"Correct name": ["bad variant", …]` to `~/.live-meeting/vocab.json`, read when the capture starts.

Only run it in meetings whose participants know they are transcribed. The reasons for each choice, and what was measured, are in [`architecture/10-mvp-decisions.md`](architecture/10-mvp-decisions.md). Making it work on other people's machines is tracked in the issues.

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
| `architecture/10-mvp-decisions.md` | The first working version: how to run it, choices and reasons |
| `architecture/diagrams/` | Sources (`.mmd`) and images (`.png`) of the diagrams |
