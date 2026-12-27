export interface Config {
  port: number;
  dataDir: string;
  mistralKey: string;
  mistralUrl: string;
  mistralModel: string;
  speakrUrl: string;
  language: string;
  retentionDays: number;
  /** Audio actually sent to Mistral is capped per meeting and track: the bill is per audio second. */
  maxAudioSecondsPerTrack: number;
  /** Chunks quieter than this (RMS of int16) are not sent, unless speech was heard in the last gateHangoverMs. */
  gateRms: number;
  gateHangoverMs: number;
  /** A meeting with no new text for this long is no longer "live". */
  liveWindowSeconds: number;
}

export function loadConfig(env: Record<string, string | undefined> = process.env): Config {
  const num = (k: string, d: number) => (env[k] !== undefined && env[k] !== "" ? Number(env[k]) : d);
  return {
    port: num("PORT", 8080),
    dataDir: env.DATA_DIR ?? "./data",
    mistralKey: env.MISTRAL_API_KEY ?? "",
    mistralUrl: env.MISTRAL_REALTIME_URL ?? "wss://api.mistral.ai/v1/audio/transcriptions/realtime",
    mistralModel: env.MISTRAL_REALTIME_MODEL ?? "voxtral-mini-transcribe-realtime-3",
    speakrUrl: (env.SPEAKR_URL ?? "https://transcription.unlockers.ai").replace(/\/$/, ""),
    language: env.LANGUAGE ?? "fr",
    retentionDays: num("RETENTION_DAYS", 30),
    maxAudioSecondsPerTrack: num("MAX_AUDIO_SECONDS_PER_TRACK", 4 * 3600),
    gateRms: num("GATE_RMS", 25),
    gateHangoverMs: num("GATE_HANGOVER_MS", 3000),
    liveWindowSeconds: num("LIVE_WINDOW_SECONDS", 900),
  };
}
