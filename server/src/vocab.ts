import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

/** {"Correct name": ["bad variant", …]}: the names are sent to Mistral as context bias, the variants are rewritten. */
export type Vocab = Record<string, string[]>;

export class VocabFile {
  path: string;
  private cached: { mtime: number; vocab: Vocab; rules: [RegExp, string][] } | null = null;
  constructor(dataDir: string) { this.path = join(dataDir, "vocab.json"); }

  get(): Vocab {
    if (!existsSync(this.path)) return {};
    try { return JSON.parse(readFileSync(this.path, "utf8")); } catch { return {}; }
  }
  set(v: Vocab) { writeFileSync(this.path, JSON.stringify(v, null, 2)); this.cached = null; }

  contextBias(): string[] { return Object.keys(this.get()).slice(0, 100); }

  correct(text: string): string {
    const v = this.get();
    for (const [good, bad] of Object.entries(v)) {
      if (!bad.length) continue;
      const rx = new RegExp(`(?<![\\p{L}\\p{N}])(${bad.map((b) => b.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).join("|")})(?![\\p{L}\\p{N}])`, "giu");
      text = text.replace(rx, good);
    }
    return text;
  }
}
