// Shared by the hook and the MCP server: reads the transcript written by capture/capture.py.
import { existsSync, readFileSync, writeFileSync, statSync } from "node:fs";
import { homedir } from "node:os";
import { join } from "node:path";

export interface Segment { i: number; ts: number; at: string; speaker: string; text: string }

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

/** Without headphones the mic hears the speakers: drop "moi" segments that repeat a nearby "autres" one. */
export function dropEchoes(segs: Segment[]): Segment[] {
  const others = segs.filter((s) => s.speaker === "autres");
  return segs.filter((s) => {
    if (s.speaker !== "moi") return true;
    const w = new Set(words(s.text));
    if (w.size < 3) return true;
    return !others.some((o) => {
      if (Math.abs(o.ts - s.ts) > 8) return false;
      const ow = new Set(words(o.text));
      let common = 0;
      for (const x of w) if (ow.has(x)) common++;
      return common / Math.min(w.size, ow.size) >= 0.6;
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
