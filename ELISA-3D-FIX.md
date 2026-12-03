# Elisa 3D portrait fix

## What changed
- The main app now loads `/elisa-3d.html` for Elisa mode instead of the old particle portrait.
- The new portrait page loads the bundled `elisa-character.fbx` locally with Three.js `FBXLoader`; it does not fetch a third-party character model.
- Added physically based lighting, responsive full-screen framing, pointer drag rotation, scroll zoom, subtle idle motion, and optional FBX animation/morph-target support.
- Preserved the existing Orb component, voice agent, gesture controls, and `elisa-level` postMessage bridge.
- The previous particle portrait and other supplied assets remain in `public/` as backups.

## Run
1. Extract this project ZIP.
2. In `elisa-ai-personal/`, run `npm ci`.
3. Run `npm run dev` and open the local app in Chrome or Edge.
4. Switch to Elisa mode. The local FBX model is loaded from `/elisa-character.fbx`.

## Verification
- The new inline JavaScript module passes `node --check`.
- A full Next.js production build and visual browser verification were not completed in this environment. The supplied FBX is large (about 66 MB), so its first load can take a while.
- Blinking and mouth movement are driven by morph targets only if the supplied FBX contains compatible targets; the page does not invent facial geometry or claim unsupported facial rigging.
