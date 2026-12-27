import { createHash } from "node:crypto";

export type AuthResult = { ok: true; owner: number } | { ok: false; status: number; message: string };
type Fetch = typeof fetch;

/**
 * The caller's Speakr API token is the credential: it is checked against Speakr (GET /api/v1/users/me) and the
 * Speakr user id owns the meetings. Nothing about the token is stored; verdicts are cached for a few minutes.
 */
export function makeAuth(speakrUrl: string, fetchFn: Fetch = fetch, okTtlMs = 300_000, failTtlMs = 30_000) {
  const cache = new Map<string, { until: number; result: AuthResult }>();
  return async function authenticate(header: string | undefined, now = Date.now()): Promise<AuthResult> {
    const m = header?.match(/^Bearer\s+(\S+)$/i);
    if (!m) return { ok: false, status: 401, message: "Authorization: Bearer <Speakr API token> required" };
    const key = createHash("sha256").update(m[1]).digest("hex");
    const hit = cache.get(key);
    if (hit && hit.until > now) return hit.result;
    let result: AuthResult;
    try {
      const res = await fetchFn(`${speakrUrl}/api/v1/users/me`, { headers: { Authorization: `Bearer ${m[1]}` } });
      if (res.status === 200) {
        const body = (await res.json()) as { id?: number };
        result = typeof body.id === "number"
          ? { ok: true, owner: body.id }
          : { ok: false, status: 502, message: "Speakr answered without a user id" };
      } else if (res.status === 403) {
        result = { ok: false, status: 403, message: "The Speakr token needs the read scope (GET /api/v1/users/me was refused)" };
      } else {
        result = { ok: false, status: 401, message: "Speakr refused this token" };
      }
    } catch {
      return { ok: false, status: 503, message: "Speakr is not reachable to check the token" };
    }
    cache.set(key, { until: now + (result.ok ? okTtlMs : failTtlMs), result });
    return result;
  };
}
