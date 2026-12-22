// MCP server (stdio): on-demand access to the live transcript. The hook handles the automatic delta.
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { z } from "zod";
import { currentMeeting, isLive, readSegments, render, wordCount, mmss } from "./store.ts";

const server = new McpServer({ name: "live-meeting", version: "0.1.0" });
const text = (t: string) => ({ content: [{ type: "text" as const, text: t }] });
const withMeeting = (f: (dir: string) => string) => {
  const dir = currentMeeting();
  return text(dir ? f(dir) : "No meeting is being captured (no transcript found).");
};

server.registerTool("meeting_status", {
  description: "Is a meeting being transcribed? Returns its name, duration and word count.",
  inputSchema: {},
}, async () => withMeeting((dir) => {
  const s = readSegments(dir);
  return `meeting=${dir.split("/").pop()} live=${isLive(dir)} segments=${s.length} words=${wordCount(s)} duration=${s.length ? mmss(s.at(-1)!.ts) : "00:00"}`;
}));

server.registerTool("meeting_read", {
  description: "Read the transcript of the current meeting by time range. Use it to get everything again, or an earlier part omitted by the automatic delta. Times are mm:ss since capture start; omit both for the whole meeting.",
  inputSchema: {
    from_seconds: z.number().optional().describe("start, seconds since capture start"),
    to_seconds: z.number().optional().describe("end, seconds since capture start"),
    last_minutes: z.number().optional().describe("alternative: only the last N minutes"),
  },
}, async ({ from_seconds, to_seconds, last_minutes }) => withMeeting((dir) => {
  let s = readSegments(dir);
  if (last_minutes && s.length) { const end = s.at(-1)!.ts; s = s.filter((x) => x.ts >= end - last_minutes * 60); }
  if (from_seconds !== undefined) s = s.filter((x) => x.ts >= from_seconds);
  if (to_seconds !== undefined) s = s.filter((x) => x.ts <= to_seconds);
  return s.length ? render(s) : "(nothing in that range)";
}));

server.registerTool("meeting_search", {
  description: "Find where something was said in the current meeting (case-insensitive substring). Returns matching segments with timestamps.",
  inputSchema: { query: z.string() },
}, async ({ query }) => withMeeting((dir) => {
  const q = query.toLowerCase();
  const hits = readSegments(dir).filter((x) => x.text.toLowerCase().includes(q));
  return hits.length ? render(hits) : `No segment mentions "${query}".`;
}));

await server.connect(new StdioServerTransport());
