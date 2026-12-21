# 04 · Session preparation

A scheduled meeting already contains free context: the time, the attendees, the client. Preparation consists of turning it into a starting point for the agent.

## Steps

1. **Read the calendar event**: title, time, attendees, description, video link.
2. **Identify the client**: by attendee domain, name in the title, or a lookup table.
3. **Gather pointers**:
   - the brain: client profile, open commitments, decisions, pending points;
   - recent emails exchanged with these attendees (and, for a shared project, those of colleagues);
   - Drive documents already sent or linked to the client.
4. **Write a short context file**, which will be the start of the session (equivalent to an instructions file specific to the meeting).
5. **Open the session** with this file.

This can be a single command run before the meeting. The component is useful **even without the live part**: a session already loaded before an appointment.

## Content of the context file

- Who the client is, current project, phase.
- Who will be present, their role.
- Last exchange and what was promised.
- Open points.
- **Index of links** (emails, documents, notes), with a one-line description each.
- Name variants to recognize in the transcript.

Rule: **index and links, not full content.** Loading tens of thousands of words of which the agent will use ten lines drowns it before it even starts. It goes and fetches the detail when it needs it.

## Stability and cache

The file does not change during the meeting. Placed at the top of the conversation, it stays cached for the whole duration. Any update must be rare and deliberate.

## Modules by meeting type

| Type | What goes into the context |
|---|---|
| Long project (large account) | History, commitments, emails from all participants, documents sent |
| Sales meeting | Position in the pipeline, frequent objections, validated answers, competitors |
| Internal check-in / committee | Previous decisions, open actions |
| Support / FAQ | Knowledge base and validated answers |

## Condition for success on "did we already send this document?"

The answer is reliable only if all colleagues' emails actually make it into the client's brain. Otherwise the agent will answer "never sent" when a colleague did send it. The agent must answer "I can't find one in what I have" rather than a categorical no. The email connectors have to be built on the brain side.

## To verify

- Rules for identifying the client from the attendees.
- Access rights to each person's mailboxes and Drive (see `07`).
