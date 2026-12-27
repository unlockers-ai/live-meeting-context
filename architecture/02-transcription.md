# 02 · Live transcription

## Needs

- **Streaming**: text as it goes, with latency of a few hundred milliseconds to a few seconds.
- **Speakers**: knowing who is speaking (at minimum "me" and "the others", ideally per person).
- **French**, with proper nouns and business jargon.
- **Custom vocabulary or after-the-fact correction**: transcription distorts names (example: a client name understood as a first name, or an organization name transcribed as another word).
- **Timestamp** per segment, to enable the delta and links to the precise moment.

## Options mentioned

| Option | Remark |
|---|---|
| Voxtral | Engine we already use; send it the captured sound and get the text back as it goes |
| Deepgram, AssemblyAI | Streaming transcription with speaker identification; latency announced at a few hundred milliseconds; to compare in French |
| On-device recognition | Some tools (Hedy) offer local recognition; useful for confidentiality |

To compare on a sample of real meetings: error rate on proper nouns, voice separation, latency, cost.

## What is used (2026-12)

**Mistral realtime transcription** (`voxtral-mini-transcribe-realtime-3`), through the live server. Measured on a two-voice test in French: first words about 1.5 s after speech, speaker changes detected correctly (`diarize`), and the shared vocabulary passed as `context_bias` fixed the project and client names. The engine also accepts `speaker_references` (to name voices) and `target_streaming_delay_ms`; neither is used yet. Weak spot seen in the test: numbers ("12 000 euros" heard as "80 000 000"). The local engine (`voxmlx`) remains the fallback of the local mode.

## Handling ambiguous names

Provide a **list of variants** per entity (client, project, person): "badly transcribed variant → correct name". The list serves twice: correcting the text, and triggering the profile lookup when a name is mentioned.

## Expected output

A log per meeting: timestamped segments with speaker, stored so they can be read by range ("from word 5500 to word 6800", or "since time T"). This is the input of component 3.
