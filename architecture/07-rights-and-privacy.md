# 07 · Rights and privacy

## Recording consent

Recording or transcribing a Teams meeting at a client's requires **informing the participants**, especially in a large group. A sentence at the start of the meeting is often enough, but it must be validated with the client. Many large accounts prohibit or restrict the processing of their meetings by an AI.

The large-account case is the most sensitive: the assistant runs on our side, not theirs. **Question to settle before building anything for this client**: their position on the transcription and AI processing of their meetings.

## No invited bot

Local capture avoids the unknown participant in the meeting, but does not remove the need for consent.

## Access rights to the brain

When the brain is shared, **not everyone necessarily needs to see all of a client's context**. An MCP relay that applies per-agent differentiated rights is the natural anchor point.

To define:
- who reads what, per client;
- who writes, and with what review (see `08`);
- the visibility of each colleague's emails in the client's brain.

## Data

- Where transcripts are stored, and for how long.
- Who can reread them.
- Local processing or at a provider for transcription and the model; some tools offer on-device recognition.
- Tie each transcript to the date, the client and the attendees, without which they are unusable and hard to delete.

## Where the data goes (live server)

- **Audio**: from the Mac to our server over TLS, relayed to Mistral for transcription, never written to disk on our side. The final recording is uploaded to Speakr by `speakr-rec`, as before.
- **Text**: stored by the live server for 30 days after the last activity, tied to the Speakr user who started the meeting; nobody else can read it. It disappears when the server next wakes for new work after that (no scheduler: if nobody uses it, old text stays until the next use). A meeting can be deleted at once (`DELETE /v1/meetings/{id}`).
- **Mistral**: the same account and provider that already transcribe the recordings in Speakr. Check its data-retention terms for the realtime service before the first client meeting.
- **Credential**: a personal Speakr API token (read scope), checked against Speakr, never stored by the live server.
- Still to settle: the notice to give participants, and each large client's position.

## Pendants and Bluetooth

A demo project showed that several pendants broadcast audio over Bluetooth without authentication. To be checked before any use during client exchanges.
