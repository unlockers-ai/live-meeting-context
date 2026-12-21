# 05 · Triggers and proactivity

To be handled after the reactive mode. Here, the agent decides on its own to offer something.

## Two distinct patterns

![Reactive and proactive: a common foundation, two triggers](diagrams/reactive-vs-proactive.png)

| | Reactive (the base project) | Proactive (variant) |
|---|---|---|
| Initiative | The user sends a message | An agent listens permanently |
| Transcribed context | Injected when the message is sent (see `03`) | Followed continuously by the agent, without user action |
| Model triggering | With each user message | On signals (question detected, name mentioned, commitment...), with a relevance filter |
| Output | Answer in the session | Suggestions in a separate chat window, visible only to the user |

The two can be combined: same capture, same transcription, same prepared context (components 1, 2, 4). What differs is the trigger: a user message on one side, a watching agent on the other. The proactive pattern assumes a process that runs continuously and decides when to call the model, whereas the reactive pattern calls the model only on request.

## Reported experiences

These items come from articles and public feedback read during the exploration; the figures have not been re-verified at the source.

- **Stay silent almost all the time.** A developer reports that, when his tool waited five seconds and offered up to five suggestions, only 47% of people read them. Once people skim alerts, the one that mattered gets skimmed too. One suggestion at a time, when the context has really changed.
- **Do not call the model on every sentence.** Accumulate context and trigger on signals.
- **Speed.** In customer support, agents expect the suggestion in under half a second, otherwise they search by hand. Someone advises sacrificing a bit of nice wording to save time.
- **Never interrupt.** Suggestions go to a separate window that only the user sees; even a likely and costly error is shown there, not announced. The rest stays discreet.

## Passive mode and active mode

- **Passive**: a checklist that ticks itself silently (closing points, qualification questions). Closed list, always visible; what remains unticked is visible ten minutes before the end.
- **Active**: a suggestion that appears in the separate window only on a specific trigger.

## Generic triggers (independent of the meeting type)

| # | Trigger | Effect | Difficulty |
|---|---|---|---|
| 1 | **Question asked** | Answer drawn from the FAQ or the brain, with a link; lets you say "I'll look into that" | Low |
| 2 | **Name or thing mentioned** (client, project, document) | Display of the profile: where the engagement stands, last exchange, open points, Drive link | Low, a search triggered by a word |
| 3 | **Commitment** ("I'll send you that", "we'll talk again Thursday") | Notes the action (who, what, when), proposes the email or the reminder at the end of the meeting | Medium |
| 4 | **Contradiction** (diverging figure, date, decision) | The only case that deserves to catch the eye | High |
| 5 | **Gap** (important topic not covered as the end approaches) | Checklist deduced rather than scripted | High |

Proposal: start with 1 and 2, which are easy to judge.

## Relevance filter

- A strict threshold: only offer when the agent is sure.
- One suggestion at a time, with a clickable source.
- Log each suggestion: displayed, used, modified, ignored. The ignored ones and the unanswered questions reveal the gaps in the brain.

## Output

No voice, and nothing shared with the meeting. Suggestions appear in a separate chat window, on a side screen or a secondary screen, that **only the user sees**: no other participant sees it, and it never interrupts the meeting.

## Badly transcribed names

Trigger 2 depends on recognizing the name. Maintain a list of variants (see `02`).
