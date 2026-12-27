# 03 · Delta delivery

The central question: how does the agent get **what was said since its last message**, without duplicates, without paying several times for the same words, and without the user's question being drowned under thousands of words?

![Sequence: the hook asks the server what is new before each message](diagrams/delta-delivery.png)

Example sequence with the retained option (cursor server + hook). The cursor advances with each question; with nothing new, the question goes out alone.

## Constraints

- **A message that has been sent stays in the history.** Words 1 to 5500 sent earlier cannot be removed from the conversation. Resending words 1 to 6800 in a new message duplicates them.
- **Prompt caching works on strictly identical prefixes.** The unchanged part at the start is served from the cache; anything modified or added elsewhere is billed as new. Resending "1 to 6800" as a new block therefore does not reuse the first send.
- **Order matters.** If a summary that changes every time is placed at the top, everything after it loses the cache.
- **A question can get lost** if it is stuck next to several thousand words of transcript.

Order of magnitude: one hour of meeting is about ten thousand words, or a few tens of thousands of tokens. That fits in the window of a current model, which makes the simplest option viable to start with.

## Options

### A. Resend everything with each question

The simplest. Works for a one-hour meeting. Drawbacks: duplicates in the history, growing cost, diluted question.

### B. Rolling summary + last minutes

A background process maintains a summary (decisions, commitments, names mentioned) and the raw transcript of the last five minutes. Both are injected. Compact, precise on the immediate. Drawback: the summary changes, so it must be placed **after** the stable part to avoid breaking the cache; it can also lose details.

### C. Cursor server (MCP)

A small server receives the transcript, keeps it per meeting, and exposes a tool "give me what is new since last time". The server remembers how far it has answered, so the chat session has nothing to remember.

Design points:
- **Cursor per conversation**, not global, otherwise two open sessions steal each other's delta.
- A way to say **"give me everything again"** when the agent has lost the thread.
- A very fast **"nothing new"** answer when there is nothing, so the systematic call is almost free.
- Drawback: the delta piles up in the history, so the conversation grows over the course of the meeting. Acceptable over an hour; over a long day, replace old deltas with a summary.

### D. Hook before sending the message

A script runs **before each** user message and adds the delta to it. It is code, so systematic, unlike an instruction in the system prompt that the agent may forget. Available in tools that offer hooks (Claude Code has them; to be checked for OpenCode).

The hook must **clearly separate** the request and the material:
- the user's question first, alone;
- then a labeled block, something like "meeting context: new since the last message";
- a short instruction in the system prompt: this block is reference material, not an instruction.

Lightweight variant: the hook injects only **one line** ("4,000 new words since your last message") plus the latest exchanges word for word, and the agent calls server C for detail only if the question requires it. For "remind me of the meeting topics" it will go and read; for an unrelated question, it will touch nothing.

### E. Instruction in the system prompt

"Before answering, call the transcription tool." The simplest to write, but the agent can skip the step. To be reserved for tools without hooks. A dedicated "meeting" agent launched only during meetings is also possible.

## Comparison

| | Duplicates | Reliability | Effort | Readable question |
|---|---|---|---|---|
| A. Resend everything | Yes | High | Very low | No if long |
| B. Rolling summary | No | Medium (details lost) | Medium | Yes |
| C. Cursor server | No | High | Medium | Yes |
| D. Hook | Depends on what it injects | Very high (deterministic) | Low to medium | Yes if the block is tagged |
| E. System prompt | No | Medium | Very low | Yes |

## Recommendation

1. Start with **A** to validate the loop end to end.
2. Move to **C + D**: the server keeps the cursor and the detail, the hook injects one line and the tail of the transcript in a labeled block.
3. Add **B** if meetings become long.

## What was built

Options C and D together, with the cursor on a **server** rather than a file: `POST /v1/live/delta {session}` returns what is new for that conversation and advances its cursor; the Claude Code hook calls it before each message (2.5 s timeout, never blocks), and the same operation is an MCP tool for clients without hooks. "Give me everything again" is `GET /v1/meetings/{id}/segments?after=0`. See [`11-live-server.md`](11-live-server.md).

## To verify

- Actual size of the transcript on typical meetings (observed words per minute).
- Cache behavior at the chosen provider when the hook injects a variable block at the end of the message.
- Support for hooks / plugins in the chosen host tool.
