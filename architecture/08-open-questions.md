# 08 · Open questions and roadmap

## Open questions

1. **Large accounts**: do they accept AI transcription of their meetings, and under what conditions?
2. **Writing into the brain**: if each meeting automatically adds its commitments and decisions, a transcription error takes hold and spreads. What level of review?
3. **Freshness**: a meeting's notes must be added quickly, otherwise a colleague sees outdated context.
4. **Host tool**: Claude Code, OpenCode or other? Criteria: MCP server, hook or plugin before sending, choice of model, configurability.
5. **Client identification** from the invitation: rules, ambiguous cases.
6. **Emails**: how to get all colleagues' emails into the client's brain, with what rights?
7. **Transcription quality** in French on proper nouns: which engine, which list of variants?
8. **Actual latency and cost** of a full meeting session.
9. **Measuring usefulness**: how will we know the suggestions help? (displayed / used / ignored)
10. **Sellable?** Since the foundation is generic, can it be offered to other teams in consulting?

## Proposed roadmap

| Step | Deliverable | Why first |
|---|---|---|
| 0 | Record and transcribe your meetings (with consent), keep date, client, attendees | Build the corpus of real questions |
| 1 | Component 4 alone: session preparation command from the calendar | Useful without the live part |
| 2 | Component 3, option A then C: the transcript delta | Technical core |
| 3 | Hook before sending, tagged block | Makes use effortless while presenting |
| 4 | One proactive trigger: name mentioned → profile | Easy to judge |
| 5 | Question detected → answer with source | Second trigger |
| 6 | Measurement and a context module for a second case (sales) | Check that the foundation is truly generic |

## Next concrete step

Specify component 3 in detail (input and output formats, meeting and conversation identifiers, behavior of "give me everything again"), then choose the host tool. None of these steps requires code at this stage.
