# Elisa v1892 — change log (package label; builds on v37 work)

## Changed (verified: production build passes)
- `components/JarvisOrb.tsx`: removed the hardcoded fake mouth shape (`open 0.25`) that was sent to the portrait on iframe load. Mouth movement now comes only from real speech data.
- `public/elisa-portrait.html`: the portrait now ignores `message` events unless they come from its own origin and from the parent window.
- `package-lock.json`: regenerated with `npm install` because the lockfile was missing Electron entries and `npm ci` refused to run. Review this diff before committing.

- `app/globals.css`: moved the "E.L.I.S.A." HUD title below the portrait's own "Elisa." logo when the portrait is visible (`.hud-title.with-portrait`), so the two no longer overlap. Not visually confirmed: the headless browser did not render the portrait.

- `public/elisa-portrait.html`: particle placement changed from random sampling to systematic (stratified) sampling across the whole portrait silhouette, with per-particle jitter. Aims to remove the grain, clumps and gaps. NOT visually verified: the headless browser loses WebGL context with 500k particles.

- `agent/src/agent.ts`: creator line updated to say Elisa was created by Sharvesh, who is her favourite guy and owner. This is set in the agent's instructions; it is not stored in Neon memory yet. Agent type-check passes.

- `public/elisa-portrait.html`: depth map is cleaned with a 3x3 median filter before use, which removes single-pixel depth spikes that pushed some particles off the portrait (the stray bright dots). Build passes; NOT visually verified.

- `public/elisa-portrait.html`: particle colour is read from a lightly blurred copy of the portrait (silhouette unchanged). This targets the dark speckle that came from single noisy source pixels. Build passes; NOT visually verified.

- `app/api/memory/route.ts` (new): server-side Neon memory API. Reads `DATABASE_URL` on the server only, creates the `elisa_memories` table, saves and loads memories, and skips exact repeats within 10 minutes. Returns 503 when not configured.
- `lib/elisaMemory.ts`: memories now save to Neon first and fall back to the browser archive if the database is unavailable.
- `package.json` / `package-lock.json`: added `@neondatabase/serverless`.
- `.env.example`: added an empty `DATABASE_URL` placeholder. No real secret is included.

- `public/elisa-head.html` (new): loads `elisa-head.glb`, drives the mouth (`MouthOpen`) from the voice level and blinks with `BlinkLeft`/`BlinkRight`. Falls back to a message if the model is missing. NOT tested in a browser.
- Blender (run on the user's PC): built the head mesh from `elisa-depth.png` and `elisa-cutout.png`, added the three shape keys, and exported `public/elisa-head.glb`. The `.glb` is NOT in this ZIP; it is already in the user's `public` folder.

## Not changed yet (still open from the problem list)
- Particle grain, streaks, and gaps — sampling changed, shoulders still speckled, needs visual check
- Live lip-sync and mouth return-to-rest — not changed, needs live test
- Eye movement visibility — not changed
- Mouth return-to-rest and interruption handling — code path noted, not yet changed or tested.
- Eye tracking and blinking — existing implementation left as-is.
- Voice latency — `lib/useVoiceAgent.ts` not changed.
- Neon memory: built and builds, but NOT tested against a real database (no DATABASE_URL here). Elisa's agent does not yet read saved memories back into her conversation.
- Text overlap — no confirmed screenshot or width provided yet.

## Tests performed
- `npm install` and `npx next build`: passed (after the CSS change too).
- Headless screenshot: the page loaded but the portrait did not render, so the overlap fix is NOT visually verified.

## Tests not performed (need a live browser, WebGL, LiveKit, or database)
- Visual check of the particle portrait, lip movement, eye tracking, blinking, voice latency, memory persistence, and text overlap at different widths.
