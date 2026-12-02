# Elisa full-screen dense particle visibility fix

Based on the existing project and its bundled `public/elisa-reference.jpg`.

- Portrait iframe and WebGL canvas explicitly occupy the full viewport (`100vw × 100vh`).
- The actual photo-derived bust is enlarged uniformly by 1.20 around its head/neck pivot, preserving face proportions while using more screen height.
- Style B particles are brighter and more legible in dark hair and clothing while retaining luminance and edge contrast from the uploaded photo.
- Particle point sizes are increased for a denser ivory-white appearance.
- Dot cores are sharper and the ivory glow is slightly stronger.
- Cache keys changed to `v=15` to avoid stale portrait responses.

Expected: a single full-screen Elisa view, with the bust using about 90% of the viewport height on a typical desktop. The source photo remains the particle-position source; no stock face or static image overlay is used.

Verification: inline portrait JavaScript syntax is checked with `node --check`. Live WebGL rendering still needs confirmation in Chrome/Edge on the target PC.
