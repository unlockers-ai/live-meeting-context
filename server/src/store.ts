import { randomUUID } from "node:crypto";
import type { Db } from "./db.ts";

export interface Meeting {
  id: string; owner: number; title: string | null; context: string | null;
  started_at: number; ended_at: number | null; last_activity: number;
}
export interface Segment { id: number; ts: number; track: string; speaker: string | null; text: string }

const words = (s: string) => s.toLowerCase().replace(/[^\p{L}\p{N}\s]/gu, "").split(/\s+/).filter(Boolean);
export const wordCount = (segs: Segment[]) => segs.reduce((n, s) => n + words(s.text).length, 0);

/** "autres 2" for a diarized speaker, "moi" when the track has no speaker label. */
export function who(s: Pick<Segment, "track" | "speaker">): string {
  const n = s.speaker?.match(/(\d+)$/)?.[1];
  return n ? `${s.track} ${n}` : s.track;
}
export const mmss = (t: number) =>
  `${String(Math.floor(t / 60)).padStart(2, "0")}:${String(Math.floor(t % 60)).padStart(2, "0")}`;
export const render = (segs: Segment[]) => segs.map((s) => `[${mmss(s.ts)}] ${who(s)}: ${s.text}`).join("\n");

/**
 * Several tracks can hear the same speech: a microphone hears the loudspeakers (the call audio, track "autres"),
 * and two microphones hear the same person. Drop a segment that repeats a nearby segment of another track:
 * "autres" always wins, between two other tracks the longer text wins.
 */
export function dropEchoes(segs: Segment[]): Segment[] {
  const sim = (a: Segment, b: Segment) => {
    if (Math.abs(a.ts - b.ts) > 8) return false;
    const w = new Set(words(a.text)), ow = new Set(words(b.text));
    if (w.size < 3 || ow.size < 3) return false;
    let common = 0;
    for (const x of w) if (ow.has(x)) common++;
    return common / Math.min(w.size, ow.size) >= 0.6;
  };
  return segs.filter((s) => {
    if (s.track === "autres") return true;
    return !segs.some((o) => {
      if (o === s || o.track === s.track || !sim(s, o)) return false;
      if (o.track === "autres") return true;
      const [lo, ls] = [words(o.text).length, words(s.text).length];
      return lo > ls || (lo === ls && o.id < s.id);
    });
  });
}

export class Store {
  db: Db;
  constructor(db: Db) { this.db = db; }

  createMeeting(owner: number, title: string | null, context: string | null, now = Date.now()): Meeting {
    const id = randomUUID();
    this.db.prepare("INSERT INTO meetings (id, owner, title, context, started_at, last_activity) VALUES (?,?,?,?,?,?)")
      .run(id, owner, title, context, now, now);
    return this.getMeeting(id)!;
  }
  getMeeting(id: string): Meeting | undefined {
    return this.db.prepare("SELECT * FROM meetings WHERE id = ?").get(id) as Meeting | undefined;
  }
  listMeetings(owner: number, limit = 50): Meeting[] {
    return this.db.prepare("SELECT * FROM meetings WHERE owner = ? ORDER BY started_at DESC LIMIT ?").all(owner, limit) as Meeting[];
  }
  patchMeeting(id: string, p: { title?: string | null; context?: string | null }) {
    if (p.title !== undefined) this.db.prepare("UPDATE meetings SET title = ? WHERE id = ?").run(p.title, id);
    if (p.context !== undefined) this.db.prepare("UPDATE meetings SET context = ? WHERE id = ?").run(p.context, id);
  }
  endMeeting(id: string, now = Date.now()) {
    this.db.prepare("UPDATE meetings SET ended_at = COALESCE(ended_at, ?) WHERE id = ?").run(now, id);
  }
  deleteMeeting(id: string) { this.db.prepare("DELETE FROM meetings WHERE id = ?").run(id); }
  touch(id: string, now = Date.now()) { this.db.prepare("UPDATE meetings SET last_activity = ? WHERE id = ?").run(now, id); }

  /** The meeting of this user that heard something in the last windowSeconds, most recent first. */
  liveMeeting(owner: number, windowSeconds: number, now = Date.now()): Meeting | undefined {
    return this.db.prepare(
      "SELECT * FROM meetings WHERE owner = ? AND ended_at IS NULL AND last_activity >= ? ORDER BY last_activity DESC LIMIT 1",
    ).get(owner, now - windowSeconds * 1000) as Meeting | undefined;
  }

  appendSegment(meetingId: string, ts: number, track: string, speaker: string | null, text: string, now = Date.now()): number {
    const r = this.db.prepare("INSERT INTO segments (meeting_id, ts, track, speaker, text) VALUES (?,?,?,?,?)")
      .run(meetingId, ts, track, speaker, text);
    this.touch(meetingId, now);
    return Number(r.lastInsertRowid);
  }
  /** All visible segments (echoes removed). */
  segments(meetingId: string): Segment[] {
    const rows = this.db.prepare("SELECT id, ts, track, speaker, text FROM segments WHERE meeting_id = ? ORDER BY id").all(meetingId) as unknown as Segment[];
    return dropEchoes(rows);
  }
  segmentsAfter(meetingId: string, after: number, limit: number): Segment[] {
    return this.segments(meetingId).filter((s) => s.id > after).slice(0, limit);
  }
  search(meetingId: string, q: string): Segment[] {
    const needle = q.toLowerCase();
    return this.segments(meetingId).filter((s) => s.text.toLowerCase().includes(needle));
  }

  /** What is new for this session since its last call; advances the cursor unless peek. */
  delta(meetingId: string, session: string, peek = false) {
    const row = this.db.prepare("SELECT last_id FROM cursors WHERE meeting_id = ? AND session = ?").get(meetingId, session) as { last_id: number } | undefined;
    const after = row?.last_id ?? 0;
    const all = this.segments(meetingId);
    const fresh = all.filter((s) => s.id > after);
    const maxId = this.db.prepare("SELECT COALESCE(MAX(id),0) AS m FROM segments WHERE meeting_id = ?").get(meetingId) as { m: number };
    if (!peek && maxId.m > after) {
      this.db.prepare("INSERT INTO cursors (meeting_id, session, last_id) VALUES (?,?,?) ON CONFLICT(meeting_id, session) DO UPDATE SET last_id = excluded.last_id")
        .run(meetingId, session, maxId.m);
    } else if (!peek && !row) {
      this.db.prepare("INSERT INTO cursors (meeting_id, session, last_id) VALUES (?,?,0)").run(meetingId, session);
    }
    return { first: !row, fresh, total: all.length };
  }

  addUsage(meetingId: string, track: string, seconds: number) {
    this.db.prepare("INSERT INTO usage (meeting_id, track, seconds) VALUES (?,?,?) ON CONFLICT(meeting_id, track) DO UPDATE SET seconds = seconds + excluded.seconds")
      .run(meetingId, track, seconds);
  }
  usage(meetingId: string, track: string): number {
    const r = this.db.prepare("SELECT seconds FROM usage WHERE meeting_id = ? AND track = ?").get(meetingId, track) as { seconds: number } | undefined;
    return r?.seconds ?? 0;
  }

  stats(meetingId: string) {
    const segs = this.segments(meetingId);
    return { segments: segs.length, words: wordCount(segs), duration: segs.length ? segs[segs.length - 1].ts : 0 };
  }

  /**
   * Remove meetings that have not heard anything for retentionDays. No scheduler: this is called when the server
   * wakes up for new work, at most once an hour (like `git gc --auto`). Returns how many were removed.
   */
  sweep(retentionDays: number, now = Date.now(), minIntervalMs = 3600_000): number {
    const last = this.db.prepare("SELECT value FROM meta WHERE key = 'last_sweep'").get() as { value: string } | undefined;
    if (last && now - Number(last.value) < minIntervalMs) return 0;
    this.db.prepare("INSERT INTO meta (key, value) VALUES ('last_sweep', ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value").run(String(now));
    const r = this.db.prepare("DELETE FROM meetings WHERE last_activity < ?").run(now - retentionDays * 86400_000);
    return Number(r.changes);
  }
}
