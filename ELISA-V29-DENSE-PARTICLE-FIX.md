# Elisa V29 — Dense full-portrait particle update

## Changes
- Increased the portrait from 180,000 to 360,000 particles.
- Changed the silhouette sampler from every second pixel to every source pixel, then samples without replacement from the shuffled face and outer-silhouette candidate pools.
- Increased the face allocation to 54% so the eyes, nose, cheeks, lips, hairline, and jaw receive enough point coverage.
- Tightened the portrait framing to keep the crown, neck, and shoulders inside the viewport with more breathing room.
- Increased particle size and minimum opacity/brightness to reduce dark gaps and improve readability.
- Updated the iframe cache key so browsers load the new portrait build.

## Validation
- The inline portrait JavaScript passes `node --check`.
- Source asset check: the supplied cutout contains approximately 966,911 pixels above the alpha threshold; the selected face and outer pools each contain enough unique source pixels for the 360,000-point allocation.
- ZIP archive integrity is checked after packaging.

## Not claimed as tested
A full Next.js build and real-browser/WebGL visual test were not run in this environment because project dependencies are not installed. Run `npm install` and `npm run build` locally, then inspect the portrait in the browser. This update specifically increases point coverage and improves framing; it does not claim phoneme-perfect lip sync or cloud-synced memory.
