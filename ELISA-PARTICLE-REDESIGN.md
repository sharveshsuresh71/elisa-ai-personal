# Elisa particle portrait redesign

Updated `public/elisa-portrait.html` to use the uploaded `public/elisa-reference.jpg` as the source for a photo-faithful particle cloud.

- Replaced the generic oval-like distribution with a head-and-shoulders silhouette mask fitted to the supplied portrait.
- Changed particle selection to feature-weighted sampling using luminance, local contrast, and edge detail so facial landmarks and hair strands survive the conversion.
- Added subtle per-particle depth for gentle head parallax while keeping torso particles stationary.
- Retained the existing WebGL loader, eye-blink animation, cursor light, clock, and page styling.
- Updated the image cache version to `v=12`.

The inline JavaScript passed `node --check`. A full Next.js production build was not verified because dependency installation timed out in this environment.
