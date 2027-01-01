# 12 · Other assistants, and the proactive variant

Two open subjects. Nothing here is built yet; it says what it would take. Claims about third-party products are from general knowledge, not tested: check the vendor's current documentation before relying on them.

## A. Beyond Claude Code

What Claude Code gives us is a **push**: a hook runs before each message and adds what is new. Other assistants have no such hook, but they can **pull** through MCP: the server already exposes `liveDelta(session)` (new text since the last call, first call includes the prep context) and `readSegments` (everything, with a cursor).

| Assistant | How | What is lost |
|---|---|---|
| Claude Desktop, claude.ai chat, Cowork | Add the server as a custom connector (remote MCP). Where the connector form cannot send an `Authorization` header, the gateway accepts the token in the URL (`?api_key=`), which then must be treated as a password. Put one instruction in a project or skill: "before answering, call `liveDelta` with session `<name>`". | Not automatic: it relies on the instruction being followed, and costs one tool call per question. |
| ChatGPT (apps / connectors in developer mode) | Same remote MCP connector, same instruction in the custom instructions. | Same; availability depends on plan. |
| GitHub Copilot (VS Code agent mode and similar) | Register the MCP server in the editor, same instruction in the repository instructions. | Same. |
| Any chatbot with no MCP | A **live view** page served by the server: the transcript scrolls, a button copies "what is new since last copy" to the clipboard, to paste into the chat. | Manual, but works everywhere, including non-command-line tools. |

Decisions to take:
1. **Pull is enough for a first version.** The cost is one tool call and some discipline; the gain is that nothing changes on the assistant side. Keep the hook only where it exists.
2. **The live view page is the universal fallback** and is also what the proactive variant needs (below). Worth building first.
3. **A plugin/skill per host** ("live-meeting": the instruction, the connector, the session name) would make the pull setup one click in the hosts that support them.

## B. Listening all the time: proactive suggestions

Today the user asks. The variant is a listener that speaks first, rarely and usefully (principles in [`05-triggers-and-proactivity.md`](05-triggers-and-proactivity.md)).

How it fits the current server, which already holds the text in order, with speakers, and the prep context:

1. **Listener on the server**: every few segments (or every ~30 s of speech), a small model receives the new text, a short rolling summary, the prep context and a list of triggers (a number contradicts an earlier one, a commitment with no owner, a name or topic with history, a question addressed to the user left unanswered).
2. **Strict filter**: it returns "nothing" most of the time; a suggestion needs a reason, a source and a confidence above a threshold, and there is a cooldown between two suggestions.
3. **A feed, not a chat**: suggestions are stored and exposed as `GET /v1/meetings/{id}/suggestions?after=…`. They are shown in the live view page or a notification visible only to the user, never spoken, never sent to the meeting.
4. **Feedback**: each suggestion can be dismissed or starred; dismissals tune the threshold.

Main risk stays too many suggestions, so the first version should only fire on two or three trigger types and be judged on real meetings. Cost: one small-model call per window, to be measured alongside the Mistral transcription cost.
