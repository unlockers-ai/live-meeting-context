# 01 · Audio capture

Goal: get a stream containing **the other voices and mine**, without depending on any action by the meeting host.

**The capture method is interchangeable. The only hard constraint is that it must be a live stream**: audio that reaches the transcriber continuously while the meeting is going on, not a recording delivered afterwards. Anything that produces such a stream fits, and the rest of the pipeline does not care how it was obtained. Because the capture runs in parallel with the call, it is independent of the meeting software.

## Why this is an issue

On a Mac, an application cannot listen to what comes out of the speakers by default. In a video call you therefore only have your own microphone, not the other people's voices, unless you capture the system sound.

## Options

| Option | Principle | Advantages | Limits |
|---|---|---|---|
| **A. Mac system sound + microphone** | Capture of the outgoing sound (via macOS audio capture APIs) mixed with the microphone | No one invited to the meeting, works with earphones, free | Needs the Mac on you, only video calls and calls made from the Mac |
| B. Virtual sound card (BlackHole) | Free, open-source virtual sound card; the video app sends its sound to it | Same effect as A | Audio setup required; Loopback (paid) does it more cleanly |
| C. Room microphone | The Mac or phone placed on the table listens to the room | Simple for in-person meetings, or a phone on speaker | Variable quality, no voice separation |
| D. Twilio relay | The call goes through a Twilio number; a copy of the audio is streamed live to the server (websocket stream) | Works with earphones and phone | Inbound: people must call the Twilio number. Outbound: callback (Twilio calls the user first, then the contact), the contact sees a different number, per-minute cost |
| E. Bot that joins the meeting (e.g. Vexa) | A robot participant joins Meet, Teams or Zoom and outputs the transcription | Nothing to install on the user's side | An unknown participant may be refused at a large account; not retained as a base |
| F. Open-source pendant (e.g. Omi) | Captures sound, sends it over Bluetooth to the phone, the app pushes to a webhook | Discreet, worn all the time | Depends on the phone and the network; a demo project showed pendants broadcasting audio over Bluetooth without authentication, so to be checked before any client use |

## Cases set aside

- **Mobile call with earphones**: on iPhone, no clean solution (Apple's choice). Either a Twilio relay, or make the call from the Mac.
- **Mobile WhatsApp**: does not go through Twilio. Use WhatsApp Desktop on the Mac, where option A captures everything.

## Recommendation

Since any streaming source will do, the options below are interchangeable. To start, **A + C**: the Mac's system sound for video calls and desk calls, the microphone (Mac or phone) for in-person meetings. The Twilio relay only for calls where the assistance is worth a few cents per minute. The pendant remains a later convenience.

## To verify

- Reliable mixing of the two tracks (system + microphone) with identification of who is speaking.
- Behavior when earphones change during a meeting.
- Details of Omi and Vexa: they are known from descriptions read online, not from a trial. To be tested before relying on them.
