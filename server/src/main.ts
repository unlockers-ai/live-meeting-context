import { loadConfig } from "./config.ts";
import { createApp } from "./app.ts";

const config = loadConfig();
if (!config.mistralKey) console.warn("MISTRAL_API_KEY is not set: audio connections will be refused");
const app = createApp(config);
app.server.listen(config.port, () => console.log(`live-transcription listening on :${config.port}`));
for (const sig of ["SIGTERM", "SIGINT"] as const) process.on(sig, () => { app.close(); process.exit(0); });
