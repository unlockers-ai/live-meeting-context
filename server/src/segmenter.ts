/**
 * Turns the small pieces Mistral streams ("Bonjour", " Marie,", …) into readable segments.
 * A segment closes when the speaker changes, a sentence ends, the text gets long, or nothing arrived for idleMs.
 */
export interface Piece { text: string; speaker: string | null }
export interface Emitted { ts: number; speaker: string | null; text: string }

export class Segmenter {
  emit: (s: Emitted) => void;
  clock: () => number; // seconds since the meeting started
  idleMs: number;
  maxChars: number;
  private buf = "";
  private speaker: string | null = null;
  private startedAt = 0;
  private lastAt = 0; // ms, from performance clock

  constructor(emit: (s: Emitted) => void, clock: () => number, opts: { idleMs?: number; maxChars?: number } = {}) {
    this.emit = emit; this.clock = clock;
    this.idleMs = opts.idleMs ?? 1800;
    this.maxChars = opts.maxChars ?? 240;
  }

  push(piece: Piece, nowMs = Date.now()) {
    if (this.buf && piece.speaker !== this.speaker) this.flush();
    if (!this.buf) { this.startedAt = this.clock(); this.speaker = piece.speaker; }
    this.buf += piece.text;
    this.lastAt = nowMs;
    const t = this.buf.trimEnd();
    if (/[.?!…]$/.test(t) || t.length > this.maxChars) this.flush();
  }

  /** Call regularly: closes a segment that has been silent for idleMs. */
  tick(nowMs = Date.now()) {
    if (this.buf && nowMs - this.lastAt >= this.idleMs) this.flush();
  }

  flush() {
    const text = this.buf.trim();
    this.buf = "";
    if (text) this.emit({ ts: this.startedAt, speaker: this.speaker, text });
  }
}
