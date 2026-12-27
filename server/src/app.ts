import { createServer, type IncomingMessage, type ServerResponse, type Server } from "node:http";
import { readFileSync, existsSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { WebSocketServer } from "ws";
import type { Config } from "./config.ts";
import { openDb } from "./db.ts";
import { Store, render, wordCount, mmss, who, type Segment } from "./store.ts";
import { makeAuth } from "./auth.ts";
import { VocabFile } from "./vocab.ts";
import { Relay } from "./relay.ts";

const here = dirname(fileURLToPath(import.meta.url));

export function createApp(config: Config, opts: { fetchFn?: typeof fetch; log?: (m: string) => void } = {}) {
  const log = opts.log ?? ((m: string) => console.log(`${new Date().toISOString()} ${m}`));
  const db = openDb(config.dataDir === ":memory:" ? ":memory:" : join(config.dataDir, "live.db"));
  const store = new Store(db);
  const vocab = new VocabFile(config.dataDir === ":memory:" ? "/tmp" : config.dataDir);
  const authenticate = makeAuth(config.speakrUrl, opts.fetchFn);
  const wss = new WebSocketServer({ noServer: true, maxPayload: 1 << 20 });

  /** The server only wakes up for new work: that is when it looks for old meetings to remove. */
  const wake = () => {
    const n = store.sweep(config.retentionDays);
    if (n) log(`sweep: removed ${n} meeting(s) older than ${config.retentionDays} days`);
  };

  const json = (res: ServerResponse, status: number, body: unknown) => {
    const s = JSON.stringify(body);
    res.writeHead(status, { "content-type": "application/json", "content-length": Buffer.byteLength(s) });
    res.end(s);
  };
  const readBody = (req: IncomingMessage): Promise<any> => new Promise((resolve, reject) => {
    let b = ""; req.on("data", (d) => { b += d; if (b.length > 65536) { reject(new Error("body too large")); req.destroy(); } });
    req.on("end", () => { try { resolve(b ? JSON.parse(b) : {}); } catch { reject(new Error("invalid JSON")); } });
  });

  const segOut = (s: Segment) => ({ id: s.id, start: Math.round(s.ts * 10) / 10, track: s.track, speaker: s.speaker, who: who(s), text: s.text });
  const meetingOut = (m: any) => ({
    id: m.id, title: m.title, context: m.context, started_at: new Date(m.started_at).toISOString(),
    ended_at: m.ended_at ? new Date(m.ended_at).toISOString() : null,
    live: !m.ended_at && Date.now() - m.last_activity < config.liveWindowSeconds * 1000,
    ...store.stats(m.id),
  });
  const owned = (id: string, owner: number) => { const m = store.getMeeting(id); return m && m.owner === owner ? m : undefined; };

  const server: Server = createServer(async (req, res) => {
    try {
      const url = new URL(req.url ?? "/", "http://x");
      const path = url.pathname;
      if (path === "/health") return json(res, 200, { status: "ok" });
      if (path === "/openapi.json") {
        const f = join(here, "..", "openapi.json");
        if (existsSync(f)) { res.writeHead(200, { "content-type": "application/json" }); return res.end(readFileSync(f)); }
        return json(res, 404, { error: "no spec" });
      }
      const a = await authenticate(req.headers.authorization);
      if (!a.ok) return json(res, a.status, { error: a.message });
      const owner = a.owner;
      const method = req.method ?? "GET";
      let m: RegExpMatchArray | null;

      if (path === "/v1/meetings" && method === "POST") {
        wake();
        const b = await readBody(req);
        const mt = store.createMeeting(owner, b.title ?? null, b.context ?? null);
        return json(res, 201, meetingOut(mt));
      }
      if (path === "/v1/meetings" && method === "GET") return json(res, 200, { meetings: store.listMeetings(owner).map(meetingOut) });
      if (path === "/v1/live" && method === "GET") {
        const mt = store.liveMeeting(owner, config.liveWindowSeconds);
        return json(res, 200, { meeting: mt ? meetingOut(mt) : null });
      }
      if (path === "/v1/live/delta" && method === "POST") {
        const b = await readBody(req);
        const session = String(b.session ?? "default").slice(0, 120);
        const mt = store.liveMeeting(owner, config.liveWindowSeconds);
        if (!mt) return json(res, 200, { meeting_id: null, first: false, context: null, segments: [], words: 0, text: "" });
        const d = store.delta(mt.id, session, b.peek === true);
        return json(res, 200, {
          meeting_id: mt.id, title: mt.title, first: d.first, context: d.first ? mt.context : null,
          segments: d.fresh.map(segOut), words: wordCount(d.fresh), text: render(d.fresh),
          from: d.fresh.length ? mmss(d.fresh[0].ts) : null, to: d.fresh.length ? mmss(d.fresh[d.fresh.length - 1].ts) : null,
        });
      }
      if (path === "/v1/vocabulary") {
        if (method === "GET") return json(res, 200, vocab.get());
        if (method === "PUT") { const b = await readBody(req); vocab.set(b); return json(res, 200, vocab.get()); }
      }
      if ((m = path.match(/^\/v1\/meetings\/([\w-]+)(?:\/(segments|search|end))?$/))) {
        const mt = owned(m[1], owner);
        if (!mt) return json(res, 404, { error: "meeting not found" });
        const sub = m[2];
        if (!sub && method === "GET") return json(res, 200, meetingOut(mt));
        if (!sub && method === "PATCH") { store.patchMeeting(mt.id, await readBody(req)); return json(res, 200, meetingOut(store.getMeeting(mt.id)!)); }
        if (!sub && method === "DELETE") { store.deleteMeeting(mt.id); res.writeHead(204); return res.end(); }
        if (sub === "end" && method === "POST") { store.endMeeting(mt.id); return json(res, 200, meetingOut(store.getMeeting(mt.id)!)); }
        if (sub === "segments" && method === "GET") {
          const after = Number(url.searchParams.get("after") ?? 0);
          const limit = Math.min(Number(url.searchParams.get("limit") ?? 500), 2000);
          const segs = store.segmentsAfter(mt.id, after, limit);
          return json(res, 200, { segments: segs.map(segOut), next_cursor: segs.length ? segs[segs.length - 1].id : after });
        }
        if (sub === "search" && method === "GET") {
          const q = url.searchParams.get("q") ?? "";
          return json(res, 200, { segments: q ? store.search(mt.id, q).map(segOut) : [] });
        }
      }
      return json(res, 404, { error: "not found" });
    } catch (e: any) {
      log(`error ${e?.message}`);
      return json(res, 400, { error: e?.message ?? "bad request" });
    }
  });

  server.on("upgrade", async (req, socket, head) => {
    const reject = (code: number, msg: string) => { socket.write(`HTTP/1.1 ${code} ${msg}\r\nConnection: close\r\n\r\n`); socket.destroy(); };
    try {
      const url = new URL(req.url ?? "/", "http://x");
      const m = url.pathname.match(/^\/v1\/meetings\/([\w-]+)\/audio$/);
      if (!m) return reject(404, "Not Found");
      const a = await authenticate(req.headers.authorization);
      if (!a.ok) return reject(a.status, "Unauthorized");
      const mt = owned(m[1], a.owner);
      if (!mt) return reject(404, "Not Found");
      if (mt.ended_at) return reject(409, "Meeting ended");
      if (!config.mistralKey) return reject(503, "Transcriber not configured");
      const track = url.searchParams.get("track") ?? "moi";
      if (!/^[a-z0-9_-]{1,32}$/.test(track)) return reject(400, "Bad track");
      wake();
      wss.handleUpgrade(req, socket, head, (ws) => {
        log(`audio connected meeting=${mt.id} track=${track}`);
        new Relay(ws, mt.id, track, mt.started_at, { config, store, vocab, log });
      });
    } catch { reject(500, "Error"); }
  });

  return { server, store, vocab, close: () => { server.close(); wss.close(); db.close(); } };
}
