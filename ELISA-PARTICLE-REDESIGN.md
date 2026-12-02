# Elisa particle style B + Orb clock

This update uses the supplied `public/elisa-reference.jpg` as the sole source for Elisa's portrait particles. The reference photo in the project was byte-checked against the uploaded image.

## Particle rendering

- Dense style B point cloud with approximately 65,740 portrait points plus 260 ambient dust points.
- A 2-pixel source sampling lattice and systematic weighted sampling prevent the repeated random clumps that made the old portrait look noisy.
- Sampling weights preserve facial highlights, eye/lip detail, hair edges, and shoulder contours from the actual photograph.
- Particle opacity follows source luminance and local contrast, so dark hair and the dark shirt remain darker instead of becoming a solid white mannequin.
- Crisp ivory-white points on the moss-black background; no generated face, generic oval, visor overlay, or unrelated stock portrait is added.
- Existing eye blink, gentle head parallax, cursor light, loader, and floating dust remain.

## Date and time

- The portrait page retains its live local date/time HUD.
- The Orb pane now has its own matching live local date/time HUD, refreshed every second.

## Files changed

- `public/elisa-portrait.html` — source-photo particle sampling and crisp point rendering; image cache key `v=13`.
- `components/JarvisOrb.tsx` — independent live clock for the Orb pane and portrait cache version.
- `app/globals.css` — digital Orb clock styling and responsive placement.

The inline portrait JavaScript passed `node --check`. TypeScript/Next.js production build could not be run because `npm ci` timed out in this environment; run `npm ci` and `npm run build` locally before deployment.
