# Elisa v27 — Dense head-and-shoulders portrait fix

This update changes the actual `public/elisa-portrait.html` particle renderer.

- Raises the portrait cloud from 66,000 to 180,000 particles.
- Allocates 48% of samples to the central face region and samples the remaining 52% from a separate non-face pool, avoiding the previous face-pool wraparound that duplicated samples and starved hair/neck/shoulders.
- Reduces point diameter to retain facial detail while increasing coverage.
- Corrects the point-fragment edge fade to use a valid ascending `smoothstep` range.
- Adjusts camera distance to leave headroom and keep the full head-and-shoulders source inside the viewport.
- Leaves existing head-only rotation, voice-envelope mouth deformation and LiveKit event bridge intact.

Validation: source-level checks and JavaScript syntax checks are recorded in the delivery notes. Browser/WebGL visual verification still requires running the project in a browser with a working WebGL context.
