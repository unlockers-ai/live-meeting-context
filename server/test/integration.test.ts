import { test } from "node:test";
import assert from "node:assert/strict";
import { createServer } from "node:http";
import { WebSocketServer, WebSocket } from "ws";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { loadConfig } from "../src/config.ts";
import { createApp } from "../src/app.ts";

const listen = (srv: any) => new Promise<number>((res) => srv.listen(0, "127.0.0.1", () => res(srv.address().port)));

test("end to end: audio in, diarized text out, per-session delta, isolation, vocabulary", async () => {
  // fake Speakr: tokens "tok-a" and "tok-b" are two different users
  const speakr = createServer((req, res) => {
    const t = req.headers.authorization;
    if (t === "Bearer tok-a") { res.end(JSON.stringify({ id: 1 })); }
    else if (t === "Bearer tok-b") { res.end(JSON.stringify({ id: 2 })); }
    else { res.writeHead(401); res.end("{}"); }
  });
  const speakrPort = await listen(speakr);

  // fake Mistral realtime: answers every audio chunk with a piece, alternating speakers
  const received: any[] = [];
  const mistral = new WebSocketServer({ port: 0, host: "127.0.0.1" });
  await new Promise((r) => mistral.on("listening", r));
  mistral.on("connection", (ws, req) => {
    received.push({ auth: req.headers.authorization, url: req.url });
    ws.send(JSON.stringify({ type: "session.created", session: { diarize: false } }));
    let n = 0;
    ws.on("message", (raw) => {
      const d = JSON.parse(raw.toString());
      if (d.type === "session.update") { received.push(d.session); ws.send(JSON.stringify({ type: "session.updated", session: { diarize: true } })); }
      if (d.type === "input_audio.append") {
        n++;
        const pieces = n === 1 ? [["Bonjour ocsine,", "speaker_1"]] : [[" ça va ?", "speaker_1"], ["Oui.", "speaker_2"]];
        for (const [text, spk] of pieces) ws.send(JSON.stringify({ type: "transcription.segment", text, start: null, end: null, speaker_id: spk }));
      }
      if (d.type === "input_audio.end") ws.send(JSON.stringify({ type: "transcription.done", text: "", usage: { prompt_audio_seconds: 1 } }));
    });
  });
  const mistralPort = (mistral.address() as any).port;

  const config = loadConfig({
    DATA_DIR: mkdtempSync(join(tmpdir(), "lt-")), MISTRAL_API_KEY: "secret-key",
    MISTRAL_REALTIME_URL: `ws://127.0.0.1:${mistralPort}/v1/audio/transcriptions/realtime`,
    SPEAKR_URL: `http://127.0.0.1:${speakrPort}`,
  });
  const app = createApp(config, { log: () => {} });
  const port = await listen(app.server);
  const base = `http://127.0.0.1:${port}`;
  const call = async (path: string, tok: string | null, method = "GET", body?: unknown) => {
    const r = await fetch(base + path, { method, headers: { ...(tok ? { authorization: `Bearer ${tok}` } : {}), "content-type": "application/json" }, body: body ? JSON.stringify(body) : undefined });
    return { status: r.status, body: r.status === 204 ? null : await r.json() };
  };

  assert.equal((await call("/v1/meetings", null)).status, 401);
  app.vocab.set({ Ocsin: ["ocsine"] });
  const created = await call("/v1/meetings", "tok-a", "POST", { title: "Test", context: "Contexte avant la réunion" });
  assert.equal(created.status, 201);
  const id = created.body.id;

  // audio: loud PCM so the gate lets it through
  const loud = Buffer.alloc(3200); for (let i = 0; i < 1600; i++) loud.writeInt16LE(4000, i * 2);
  const ws = new WebSocket(`ws://127.0.0.1:${port}/v1/meetings/${id}/audio?track=autres`, { headers: { authorization: "Bearer tok-a" } });
  await new Promise((r, j) => { ws.on("open", r); ws.on("error", j); });
  await new Promise((r) => setTimeout(r, 300));
  ws.send(loud); await new Promise((r) => setTimeout(r, 150));
  ws.send(loud); await new Promise((r) => setTimeout(r, 150));
  ws.send(loud); await new Promise((r) => setTimeout(r, 300));

  const live = await call("/v1/live", "tok-a");
  assert.equal(live.body.meeting.id, id); assert.equal(live.body.meeting.live, true);

  const d1 = await call("/v1/live/delta", "tok-a", "POST", { session: "s1" });
  assert.equal(d1.body.first, true);
  assert.equal(d1.body.context, "Contexte avant la réunion");
  assert.match(d1.body.text, /autres 1: Bonjour Ocsin, ça va \?/);   // vocabulary applied, two pieces joined
  assert.match(d1.body.text, /autres 2: Oui\./);                     // diarized speaker
  const d2 = await call("/v1/live/delta", "tok-a", "POST", { session: "s1" });
  assert.equal(d2.body.segments.length, 0); assert.equal(d2.body.first, false);
  const other = await call("/v1/live/delta", "tok-a", "POST", { session: "s2" });
  assert.ok(other.body.segments.length >= 2);                        // another session has its own cursor

  // isolation between users
  assert.equal((await call(`/v1/meetings/${id}`, "tok-b")).status, 404);
  assert.equal((await call("/v1/live", "tok-b")).body.meeting, null);
  const wsB = new WebSocket(`ws://127.0.0.1:${port}/v1/meetings/${id}/audio`, { headers: { authorization: "Bearer tok-b" } });
  const bStatus = await new Promise((r) => { wsB.on("unexpected-response", (_q, s) => r(s.statusCode)); wsB.on("error", () => {}); });
  assert.equal(bStatus, 404);

  // reads
  const segs = await call(`/v1/meetings/${id}/segments?after=0`, "tok-a");
  assert.ok(segs.body.segments.length >= 2); assert.ok(segs.body.next_cursor > 0);
  assert.equal((await call(`/v1/meetings/${id}/search?q=oui`, "tok-a")).body.segments.length >= 1, true);

  // Mistral got the server-side key and the diarization / vocabulary session
  assert.equal(received[0].auth, "Bearer secret-key");
  assert.match(received[0].url, /model=voxtral-mini-transcribe-realtime-3/);
  assert.equal(received[1].diarize, true); assert.deepEqual(received[1].context_bias, ["Ocsin"]);

  // end of the meeting: no more live, delete works
  ws.close(); await new Promise((r) => setTimeout(r, 200));
  assert.equal((await call(`/v1/meetings/${id}/end`, "tok-a", "POST")).status, 200);
  assert.equal((await call("/v1/live", "tok-a")).body.meeting, null);
  assert.equal((await call(`/v1/meetings/${id}`, "tok-a", "DELETE")).status, 204);

  app.close(); mistral.close(); speakr.close();
});
