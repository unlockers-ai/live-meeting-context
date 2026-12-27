import { test } from "node:test";
import assert from "node:assert/strict";
import { openDb } from "../src/db.ts";
import { Store, dropEchoes, type Segment } from "../src/store.ts";
import { Segmenter } from "../src/segmenter.ts";
import { Gate, rms16 } from "../src/relay.ts";
import { makeAuth } from "../src/auth.ts";

const mkStore = () => new Store(openDb(":memory:"));

test("segmenter closes on sentence end, speaker change and idle", () => {
  const out: any[] = [];
  let t = 0;
  const s = new Segmenter((e) => out.push(e), () => t);
  s.push({ text: "Bonjour", speaker: "speaker_1" }, 0);
  s.push({ text: " Marie,", speaker: "speaker_1" }, 100);
  assert.equal(out.length, 0);
  t = 2; s.push({ text: " ça va ?", speaker: "speaker_1" }, 200);
  assert.deepEqual(out.map((e) => e.text), ["Bonjour Marie, ça va ?"]);
  t = 5; s.push({ text: "Oui", speaker: "speaker_2" }, 300);
  s.push({ text: " et toi", speaker: "speaker_1" }, 400); // speaker change closes "Oui"
  assert.equal(out.at(-1).text, "Oui");
  s.tick(400 + 1000); assert.equal(out.length, 2);       // not idle long enough
  s.tick(400 + 2000); assert.equal(out.at(-1).text, "et toi");
  assert.equal(out[0].ts, 0); assert.equal(out[1].ts, 5);
});

test("delta: per-session cursor, nothing new, peek", () => {
  const st = mkStore(); const m = st.createMeeting(1, "t", "ctx");
  st.appendSegment(m.id, 1, "autres", "speaker_1", "premier segment ici");
  const a = st.delta(m.id, "A");
  assert.equal(a.first, true); assert.equal(a.fresh.length, 1);
  assert.equal(st.delta(m.id, "A").fresh.length, 0);
  assert.equal(st.delta(m.id, "A").first, false);
  assert.equal(st.delta(m.id, "B").fresh.length, 1);          // another session has its own cursor
  st.appendSegment(m.id, 9, "moi", null, "une question nouvelle");
  assert.equal(st.delta(m.id, "A", true).fresh.length, 1);    // peek
  assert.equal(st.delta(m.id, "A").fresh.length, 1);          // still there: peek did not advance
  assert.equal(st.delta(m.id, "A").fresh.length, 0);
});

test("echo filter works per track", () => {
  const seg = (id: number, ts: number, track: string, text: string): Segment => ({ id, ts, track, speaker: null, text });
  const out = dropEchoes([
    seg(1, 10, "autres", "La livraison est prévue le 15 janvier."),
    seg(2, 11, "moi", "La livraison est prévue le 15 janvier."),
    seg(3, 30, "moi", "Et pour le budget alors ?"),
    seg(4, 40, "mic-a", "On valide la livraison pour le quinze janvier"),
    seg(5, 41, "mic-b", "On valide la livraison pour le quinze janvier"),
  ]);
  assert.deepEqual(out.map((s) => s.id), [1, 3, 4]);
});

test("sweep removes old meetings only, at most once an hour", () => {
  const st = mkStore(); const day = 86400_000; const now = 100 * day;
  const old = st.createMeeting(1, "old", null, now - 40 * day);
  const fresh = st.createMeeting(1, "fresh", null, now - 2 * day);
  st.appendSegment(old.id, 1, "moi", null, "vieux texte ici présent", now - 40 * day);
  assert.equal(st.sweep(30, now), 1);
  assert.equal(st.getMeeting(old.id), undefined);
  assert.ok(st.getMeeting(fresh.id));
  assert.equal(st.db.prepare("SELECT COUNT(*) c FROM segments").get()!.c, 0);   // cascade
  assert.equal(st.sweep(30, now + 1000), 0);                                    // too soon
  assert.equal(st.sweep(30, now + 2 * 3600_000), 0);                            // nothing left to remove
});

test("live meeting: owner scoped, ended and idle ones excluded", () => {
  const st = mkStore(); const now = Date.now();
  const m = st.createMeeting(1, "a", null, now);
  assert.equal(st.liveMeeting(1, 900, now)?.id, m.id);
  assert.equal(st.liveMeeting(2, 900, now), undefined);
  assert.equal(st.liveMeeting(1, 900, now + 1000_000), undefined);
  st.endMeeting(m.id); assert.equal(st.liveMeeting(1, 900, now), undefined);
});

test("gate lets speech through with a hangover and drops silence", () => {
  const loud = Buffer.alloc(3200); for (let i = 0; i < 1600; i++) loud.writeInt16LE(3000, i * 2);
  const quiet = Buffer.alloc(3200);
  assert.ok(rms16(loud) > 1000); assert.equal(rms16(quiet), 0);
  const g = new Gate(25, 3000);
  assert.equal(g.pass(quiet, 0), false);
  assert.equal(g.pass(loud, 1000), true);
  assert.equal(g.pass(quiet, 2000), true);   // hangover
  assert.equal(g.pass(quiet, 4500), false);
});

test("auth: valid token, wrong scope, refused, cached", async () => {
  let calls = 0;
  const fake = (async (_u: string, init: any) => {
    calls++;
    const t = init.headers.Authorization;
    if (t === "Bearer good") return new Response(JSON.stringify({ id: 7 }), { status: 200 });
    if (t === "Bearer upload") return new Response("{}", { status: 403 });
    return new Response("{}", { status: 401 });
  }) as unknown as typeof fetch;
  const auth = makeAuth("http://speakr", fake);
  assert.deepEqual(await auth("Bearer good"), { ok: true, owner: 7 });
  assert.deepEqual(await auth("Bearer good"), { ok: true, owner: 7 });
  assert.equal(calls, 1);
  const up: any = await auth("Bearer upload"); assert.equal(up.status, 403);
  const bad: any = await auth("Bearer nope"); assert.equal(bad.status, 401);
  const none: any = await auth(undefined); assert.equal(none.status, 401);
});
