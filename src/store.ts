// Shared by the hook and the MCP server: reads the transcript written by capture/capture.py.
import { existsSync, readFileSync, writeFileSync, statSync } from "node:fs";
import { homedir } from "node:os";
import { join } from "node:path";

export interface Segment { i: number; ts: number; at: string; speaker: string; track?: string; text: string }
const trackOf = (s: Segment) => s.track ?? s.speaker;

export const HOME = process.env.LMC_HOME ?? join(homedir(), ".live-meeting");
const ACTIVE_WINDOW_S = 15 * 60; // a meeting with no new words for 15 min is no longer "live"

export function currentMeeting(): string | null {
  const p = join(HOME, "current");
  if (!existsSync(p)) return null;
  const dir = readFileSync(p, "utf8").trim();
  return existsSync(join(dir, "transcript.jsonl")) ? dir : null;
}

export function isLive(dir: string): boolean {
  return (Date.now() - statSync(join(dir, "transcript.jsonl")).mtimeMs) / 1000 < ACTIVE_WINDOW_S;
}

const words = (s: string) => s.toLowerCase().replace(/[^\p{L}\p{N}\s]/gu, "").split(/\s+/).filter(Boolean);

/**
 * Several tracks can hear the same speech: the mic hears the speakers ("autres"), and two room mics hear the same person.
 * Drop a mic segment that repeats a nearby segment of another track (tracks = one per mic, plus the call audio): "autres" always wins, between mics the longer text wins.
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
    if (s.speaker === "autres") return true;
    return !segs.some((o) => {
      if (o === s || trackOf(o) === trackOf(s) || !sim(s, o)) return false;
      if (o.speaker === "autres") return true;
      const [lo, ls] = [words(o.text).length, words(s.text).length];
      return lo > ls || (lo === ls && o.i < s.i);
    });
  });
}

export function readSegments(dir: string): Segment[] {
  const raw = readFileSync(join(dir, "transcript.jsonl"), "utf8").split("\n").filter(Boolean);
  const segs: Segment[] = [];
  raw.forEach((l, i) => {
    try { segs.push({ i, ...JSON.parse(l) }); } catch { /* half-written last line */ }
  });
  return dropEchoes(segs);
}

export const mmss = (t: number) =>
  `${String(Math.floor(t / 60)).padStart(2, "0")}:${String(Math.floor(t % 60)).padStart(2, "0")}`;
export const render = (segs: Segment[]) => segs.map((s) => `[${mmss(s.ts)}] ${s.speaker}: ${s.text}`).join("\n");
export const wordCount = (segs: Segment[]) => segs.reduce((n, s) => n + words(s.text).length, 0);

// --- one cursor per Claude Code session, so two open sessions never steal each other's delta ---
const cursorFile = (dir: string) => join(dir, "cursors.json");
function loadCursors(dir: string): Record<string, number> {
  try { return JSON.parse(readFileSync(cursorFile(dir), "utf8")); } catch { return {}; }
}

/** What is new for this session. Advances the cursor unless peek. */
export function delta(dir: string, sessionId: string, peek = false) {
  const cursors = loadCursors(dir);
  const from = cursors[sessionId] ?? -1; // -1 = this session has never been served
  const all = readSegments(dir);
  const fresh = all.filter((s) => s.i > from);
  if (!peek && all.length) {
    cursors[sessionId] = Math.max(from, ...all.map((s) => s.i));
    writeFileSync(cursorFile(dir), JSON.stringify(cursors));
  }
  return { first: from === -1, fresh, total: all.length };
}

export function readContextFile(dir: string): string | null {
  const p = join(dir, "context.md");
  return existsSync(p) ? readFileSync(p, "utf8") : null;
}
