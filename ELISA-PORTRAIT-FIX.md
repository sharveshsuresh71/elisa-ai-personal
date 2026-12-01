# Elisa portrait WebGL fix

## Fixed
- Vertex and fragment shaders now both explicitly declare `precision mediump float`, so the shared `uTime` uniform has matching precision.
- WebGL program creation, shader compilation, and program linking are checked before uniform lookup.
- Uniform locations are cached only after a successfully linked program exists.
- Resize events are safe before and during initialization; they no longer call `getUniformLocation` with a missing/invalid program.
- Updated portrait and image query versions to `v=4` to bypass stale browser caches.
- Added a local SVG favicon to avoid the previous favicon 404.

## Files
- `public/elisa-portrait.html`
- `public/elisa-reference.jpg`
- `public/favicon.svg`
- `components/JarvisOrb.tsx` (portrait iframe cache version)

## Run locally
```bash
npm ci
npm run build
npm run dev
```

Open `/elisa-portrait.html` directly first, then open the main app.
