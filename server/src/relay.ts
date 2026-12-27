/**
 * Audio relay: the capture agent sends 16 kHz mono PCM16 over a WebSocket (binary frames), we forward it to
 * Mistral realtime transcription and store the text. The audio is never written anywhere.
 */
import WebSocket from "ws";
import type { Config } from "./config.ts";
import type { Store } from "./store.ts";
import type { VocabFile } from "./vocab.ts";
import { Segmenter } from "./segmenter.ts";

export const rms16 = (buf: Buffer): number => {
  const n = Math.floor(buf.length / 2);
  if (!n) return 0;
  let sum = 0;
  for (let i = 0; i < n; i++) { const v = buf.readInt16LE(i * 2); sum += v * v; }
  return Math.sqrt(sum / n);
};

/** Decides which chunks are worth paying for: speech, plus a short hangover so word endings are not cut. */
export class Gate {
  threshold: number; hangoverMs: number; private lastLoud = -Infinity;
  constructor(threshold: number, hangoverMs: number) { this.threshold = threshold; this.hangoverMs = hangoverMs; }
  pass(chunk: Buffer, nowMs: number): boolean {
    if (rms16(chunk) >= this.threshold) { this.lastLoud = nowMs; return true; }
    return nowMs - this.lastLoud <= this.hangoverMs;
  }
}

export interface RelayDeps { config: Config; store: Store; vocab: VocabFile; log: (msg: string) => void }

export class Relay {
  private client: WebSocket;
  private deps: RelayDeps;
  private meetingId: string;
  private track: string;
  private upstream: WebSocket | null = null;
  private upstreamReady = false;
  private queue: Buffer[] = [];
  private closing = false;
  private done: (() => void) | null = null;
  private retry = 0;
  private gate: Gate;
  private segmenter: Segmenter;
  private timer: NodeJS.Timeout;
  private diarizeOn = true;
  private startedAt: number;
  private capped = false;

  constructor(client: WebSocket, meetingId: string, track: string, startedAt: number, deps: RelayDeps) {
    this.client = client; this.meetingId = meetingId; this.track = track; this.deps = deps; this.startedAt = startedAt;
    this.gate = new Gate(deps.config.gateRms, deps.config.gateHangoverMs);
    this.segmenter = new Segmenter(
      (s) => {
        const text = this.deps.vocab.correct(s.text);
        this.deps.store.appendSegment(this.meetingId, s.ts, this.track, s.speaker, text);
      },
      () => (Date.now() - this.startedAt) / 1000,
    );
    this.timer = setInterval(() => this.segmenter.tick(), 500);
    client.on("message", (data, isBinary) => this.onClient(data as Buffer, isBinary));
    client.on("close", () => this.onClientClose());
    client.on("error", () => this.onClientClose());
    this.connectUpstream();
  }

  private send(obj: unknown) { if (this.client.readyState === WebSocket.OPEN) this.client.send(JSON.stringify(obj)); }

  private onClient(data: Buffer, isBinary: boolean) {
    if (!isBinary) {
      try { if (JSON.parse(data.toString()).type === "end") this.onClientClose(); } catch { /* ignore */ }
      return;
    }
    if (this.capped) return;
    if (!this.gate.pass(data, Date.now())) return;
    const seconds = data.length / 32000;
    const used = this.deps.store.usage(this.meetingId, this.track);
    if (used + seconds > this.deps.config.maxAudioSecondsPerTrack) {
      this.capped = true;
      this.send({ type: "status", message: "audio cap reached for this track; no more audio is transcribed" });
      this.deps.log(`cap reached meeting=${this.meetingId} track=${this.track}`);
      return;
    }
    this.deps.store.addUsage(this.meetingId, this.track, seconds);
    if (this.upstreamReady) this.append(data);
    else if (this.queue.length < 100) this.queue.push(data); // about 10 s while (re)connecting
  }

  private append(chunk: Buffer) {
    this.upstream?.send(JSON.stringify({ type: "input_audio.append", audio: chunk.toString("base64") }));
  }

  private connectUpstream() {
    const { config } = this.deps;
    const url = `${config.mistralUrl}?model=${encodeURIComponent(config.mistralModel)}`;
    const ws = new WebSocket(url, { headers: { Authorization: `Bearer ${config.mistralKey}` } });
    this.upstream = ws; this.upstreamReady = false;
    ws.on("message", (raw) => {
      let d: any;
      try { d = JSON.parse(raw.toString()); } catch { return; }
      switch (d.type) {
        case "session.created":
          ws.send(JSON.stringify({ type: "session.update", session: {
            audio_format: { encoding: "pcm_s16le", sample_rate: 16000 },
            diarize: true, language: config.language, context_bias: this.deps.vocab.contextBias(),
          } }));
          break;
        case "session.updated":
          this.diarizeOn = d.session?.diarize !== false;
          this.upstreamReady = true; this.retry = 0;
          for (const c of this.queue.splice(0)) this.append(c);
          this.send({ type: "status", message: "ready" });
          break;
        case "transcription.segment":
          this.segmenter.push({ text: d.text ?? "", speaker: d.speaker_id ?? null });
          break;
        case "transcription.text.delta":
          if (!this.diarizeOn) this.segmenter.push({ text: d.text ?? "", speaker: null });
          break;
        case "transcription.done":
          this.deps.log(`done meeting=${this.meetingId} track=${this.track} audio_s=${d.usage?.prompt_audio_seconds}`);
          this.segmenter.flush();
          this.done?.();
          break;
        case "error":
          this.deps.log(`mistral error meeting=${this.meetingId} track=${this.track} ${JSON.stringify(d.error ?? d).slice(0, 300)}`);
          this.send({ type: "status", message: "transcriber error" });
          break;
      }
    });
    ws.on("close", () => {
      this.upstreamReady = false;
      if (this.closing || this.client.readyState !== WebSocket.OPEN) return;
      const wait = Math.min(1000 * 2 ** this.retry++, 15000);
      this.send({ type: "status", message: "reconnecting" });
      this.deps.log(`upstream closed, retry in ${wait}ms meeting=${this.meetingId} track=${this.track}`);
      setTimeout(() => { if (!this.closing) this.connectUpstream(); }, wait);
    });
    ws.on("error", (e) => this.deps.log(`upstream error ${e.message}`));
  }

  private async onClientClose() {
    if (this.closing) return;
    this.closing = true;
    clearInterval(this.timer);
    const up = this.upstream;
    if (up && up.readyState === WebSocket.OPEN && this.upstreamReady) {
      const finished = new Promise<void>((res) => { this.done = res; setTimeout(res, 4000); });
      up.send(JSON.stringify({ type: "input_audio.end" }));
      await finished;
    }
    this.segmenter.flush();
    try { up?.close(); } catch { /* ignore */ }
    try { this.client.close(); } catch { /* ignore */ }
  }
}
