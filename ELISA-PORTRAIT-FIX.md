# Elisa portrait update

## Portrait changes
- Uses the supplied `public/elisa-reference.jpg` as the source for the particle positions; the photograph itself is not displayed as a page overlay.
- Builds a 66,000-particle ivory point-cloud portrait on a moss-black background.
- Samples the face and hair with brightness/edge-weighted distribution so facial landmarks remain clearer while dark hair and clothing still form the bust.
- Uses a portrait-shaped head, neck, shoulder and chest mask to avoid rectangular background artifacts.
- Adds a subtle dotted visor outline and small botanical sprig without filling the eye area.
- Keeps the neck, shoulders and chest still while the head follows pointer movement; eye-region particles have subtle gaze and blink motion.
- Adds drifting dust, particle twinkle, cursor illumination and a loading indicator.
- Vertex and fragment shaders both use `highp float`; shader compile/link status is checked before uniform lookup.
- Uniform locations are cached only after a successfully linked program exists. Resize is safe during initialization.
- Portrait iframe and image cache versions are set to `v=5`.

## Files changed
- `public/elisa-portrait.html`
- `components/JarvisOrb.tsx`
- `ELISA-PORTRAIT-FIX.md`

The supplied face image remains at `public/elisa-reference.jpg`. No FBX model is required for this particle portrait.

## Run locally
```bash
npm ci
npm run build
npm run dev
```

Open `/elisa-portrait.html` directly first, then open the main app and select **ELISA PORTRAIT**.
