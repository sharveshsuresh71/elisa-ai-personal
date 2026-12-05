# Elisa v1892 — change log (package label; builds on v37 work)

## Changed (build passes)
- `components/JarvisOrb.tsx`: removed the hardcoded fake mouth shape (`open 0.25`) sent to the portrait on iframe load. Mouth movement now comes only from real speech data. Portrait iframe cache version bumped to `v=37-systematic-particles`.
- `public/elisa-portrait.html`: ignores `message` events unless they come from its own origin and the parent window.
- `public/elisa-portrait.html`: particle placement changed from random to systematic (stratified) sampling across the whole silhouette, with per-particle jitter. Aims to reduce grain, clumps, and gaps; shoulders still need a visual check.
- `public/elisa-portrait.html`: depth map cleaned with a 3x3 median filter to remove single-pixel depth spikes (stray bright dots).
- `public/elisa-portrait.html`: particle colour read from a lightly blurred copy of the portrait (silhouette unchanged) to reduce dark speckle.
- `app/globals.css`: HUD title moved below the portrait's "Elisa." logo when the portrait is visible (`.hud-title.with-portrait`).
- `agent/src/agent.ts`: creator line says Elisa was created by Sharvesh, her favourite guy and owner. Agent type-check passes.
- `app/api/memory/route.ts` (new): server-side Neon memory API. Reads `DATABASE_URL` on the server only, creates the `elisa_memories` table, saves and loads memories, and skips exact repeats within 10 minutes. Returns 503 when not configured.
- `lib/elisaMemory.ts`: memories save to Neon first and fall back to the browser archive if the database is unavailable.
- `package.json` / `package-lock.json`: added `@neondatabase/serverless`; lockfile was regenerated because it was missing Electron entries and `npm ci` refused to run. Review the lockfile diff before committing.
- `.env.example`: added an empty `DATABASE_URL` placeholder. No real secret is included.
- `public/elisa-head.html` (new): loads `elisa-head.glb`, drives the mouth (`MouthOpen`) from the voice level, and blinks with `BlinkLeft`/`BlinkRight`. Falls back to a message if the model is missing. NOT tested in a browser.
- Blender (run on the user's PC): built the head mesh from `elisa-depth.png` and `elisa-cutout.png`, added the three shape keys, and exported `public/elisa-head.glb`. The `.glb` is NOT in this ZIP; it is already in the user's `public` folder.

## Not changed yet (still open)
- Particle grain, streaks, and gaps: sampling changed, but shoulders remain speckled and need a visual check.
- Live lip-sync, mouth return-to-rest, and interruption handling: need live testing; interruption handling is not changed.
- Eye tracking and blinking: existing implementation left as-is; needs a visual check.
- Voice latency: `lib/useVoiceAgent.ts` not changed.
- Neon memory: built, but NOT tested against a real database (no `DATABASE_URL` here). Elisa's agent does not yet read saved memories back into her conversation.
- Text overlap: first fix applied; needs a visual check at different widths.

## Tests performed
- `npm install` and `npx next build`: passed.
- Agent type-check: passed.
- Headless browser: page loads, but the WebGL renderer loses its context with 500k particles, so the portrait and visual changes are NOT verified.

## Tests not performed (need a live browser, WebGL, LiveKit, or database)
- Visual check of the particle portrait, lip movement, eye tracking, blinking, voice latency, memory persistence, and text overlap at different widths.

## Tests not performed (need a live browser, WebGL, LiveKit, or database)
- Visual check of the particle portrait, lip movement, eye tracking, blinking, voice latency, memory persistence, and text overlap at different widths.
