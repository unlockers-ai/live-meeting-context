import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { delta, dropEchoes } from "./store.ts";

const seg = (i: number, ts: number, speaker: string, text: string, track?: string) => ({ i, ts, at: "", speaker, track, text });
const mk = (lines: object[]) => {
  const d = mkdtempSync(join(tmpdir(), "lmc-"));
  writeFileSync(join(d, "transcript.jsonl"), lines.map((l) => JSON.stringify(l)).join("\n") + "\n");
  return d;
};

test("delta returns only what is new, per session", () => {
  const d = mk([{ ts: 1, at: "", speaker: "autres", text: "premier segment ici" }]);
  assert.equal(delta(d, "A").fresh.length, 1);
  assert.equal(delta(d, "A").fresh.length, 0);          // nothing new -> empty
  assert.equal(delta(d, "B").fresh.length, 1);          // another session has its own cursor
  writeFileSync(join(d, "transcript.jsonl"),
    JSON.stringify({ ts: 1, at: "", speaker: "autres", text: "premier segment ici" }) + "\n" +
    JSON.stringify({ ts: 9, at: "", speaker: "moi", text: "une question nouvelle" }) + "\n");
  assert.deepEqual(delta(d, "A").fresh.map((s) => s.text), ["une question nouvelle"]);
});

test("peek does not advance the cursor", () => {
  const d = mk([{ ts: 1, at: "", speaker: "moi", text: "bonjour tout le monde" }]);
  delta(d, "A", true);
  assert.equal(delta(d, "A").fresh.length, 1);
});

test("mic echo of the other side is dropped, real speech kept", () => {
  const out = dropEchoes([
    seg(0, 10, "autres", "La livraison est prévue le 15 janvier."),
    seg(1, 11, "moi", "La livraison est prévue le 15 janvier."),
    seg(2, 30, "moi", "Et pour le budget alors ?"),
  ]);
  assert.deepEqual(out.map((s) => s.i), [0, 2]);
});

test("two mics hearing the same speech keep one copy", () => {
  const out = dropEchoes([
    seg(0, 10, "moi", "On valide la livraison pour le quinze janvier", "micro MacBook"),
    seg(1, 11, "moi", "On valide la livraison pour le quinze janvier", "micro AirPods"),
  ]);
  assert.deepEqual(out.map((s) => s.i), [0]);
});
