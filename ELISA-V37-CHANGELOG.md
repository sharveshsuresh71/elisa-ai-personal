# Elisa v1892 — change log (package label; builds on v37 work)

## Changed (build passes)
- `components/JarvisOrb.tsx`: removed the hardcoded fake mouth shape (`open 0.25`) sent to the portrait on iframe load. Mouth movement now comes only from real speech data. Portrait iframe cache version bumped to `v=37-systematic-particles`.
- `public/elisa-portrait.html`: ignores `message` events unless they come from its own origin and parent window.
- `public/elisa-portrait.html`: particle placement changed from random to systematic (stratified) sampling across the whole silhouette, with per-particle jitter. NOT visually verified.
- `public/elisa-portrait.html`: depth map cleaned with a 3x3 median filter to remove single-pixel depth spikes (stray bright dots). NOT visually verified.
- `public/elisa-portrait.html`: particle colour read from a lightly blurred copy of the portrait (silhouette unchanged) to reduce dark speckle. NOT visually verified.
- `app/globals.css`: HUD title moved below the portrait's "Elisa." logo when the portrait is visible (`.hud-title.with-portrait`). NOT visually verified.
- `agent/src/agent.ts`: creator line says Elisa was created by Sharvesh, her favourite guy and owner. Agent type-check passes.
- `app/api/memory/route.ts` (new): server-side Neon memory API. Reads `DATABASE_URL` on the server only, creates the `elisa_memories` table, saves and loads memories, skips exact repeats within 10 minutes. Returns 503 when not configured.
- `lib/elisaMemory.ts`: memories save to Neon first and fall back to the browser archive if the database is unavailable.
- `package.json` / `package-lock.json`: added `@neondatabase/serverless`. Review the lockfile diff before committing.
- `.env.example`: added an empty `DATABASE_URL` placeholder. No real secret included.

## Not changed yet (still open)
- Particle grain, streaks, and gaps: sampling changed, shoulders still speckled, needs a visual check.
- Live lip-sync and mouth return-to-rest: not changed, needs a live test.
- Interruption handling: not changed.
- Eye tracking and blinking: existing implementation left as-is.
- Voice latency: `lib/useVoiceAgent.ts` not changed.
- Neon memory: built and builds, but NOT tested against a real database (no DATABASE_URL here). Elisa's agent does not yet read saved memories back into her conversation.
- Text overlap: first fix applied; needs a visual check at different widths.

## Tests performed
- `npm install` and `npx next build`: passed.
- Agent type-check: passed.
- Headless browser: the page loads, but the WebGL renderer loses its context with 500k particles, so visual results are NOT verified.

## Tests not performed (need a live browser, WebGL, LiveKit, or database)
- Visual check of the particle portrait, lip movement, eye tracking, blinking, voice latency, memory persistence, and text overlap at different widths.
