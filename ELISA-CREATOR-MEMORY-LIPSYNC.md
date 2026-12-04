# Elisa creator identity and memory status

## Creator identity
Sharvesh is Elisa's creator. The LiveKit agent instructions now answer:
"I was created by Sharvesh, my brilliant boss and my favourite guy in the world."

OpenAI is described only as the language-model technology provider. LiveKit is
described as the real-time voice transport/service provider.

## Memory status
This project currently has **no persistent memory implementation**:
- no Neon or PostgreSQL connection/configuration;
- no `DATABASE_URL`;
- no Prisma or Drizzle schema/client;
- no Supabase memory store;
- no chat-history persistence layer.

Elisa can use the conversation context during the current LiveKit session. That
context is not durable memory and is not guaranteed to survive disconnects or
new sessions. The agent must not claim otherwise.

No database, Neon project, or new external service was created for this update.

## Lip-sync implementation
The deployed portrait is `public/elisa-portrait.html`, loaded by
`components/JarvisOrb.tsx`. The iframe cache key is now
`v=26-sharvesh-lipsync`. LiveKit remote audio is measured using time-domain RMS
with attack/release smoothing and passed to the portrait as `elisa-level`.
The portrait uses that envelope to separate upper- and lower-lip particle sets.

This is amplitude-driven speech articulation, not phoneme-perfect viseme
animation. Exact phoneme shapes require viseme/phoneme timing data from the TTS
pipeline, which this project does not currently expose to the portrait.
