# Elisa V31 — particle distribution, lips and eyes

- Replaced shuffled-pixel sampling with stratified scanline sampling over the complete alpha silhouette. 500,000 samples are allocated proportionally across all image rows and evenly spaced horizontally to reduce random clusters and gaps in hair, neck, clothing and shoulders.
- Reduced lip displacement to a small eased range and removed jaw/cheek deformation. Only particles tagged as upper/lower lip are displaced.
- Recolored dark pixels in the inner-mouth region to a warm burgundy so small lip openings do not read as a pure black void.
- Increased pupil gaze displacement and eyelid compression; added subtle idle eye saccades while retaining cursor tracking.
- Increased camera fit margin to keep the full head-and-shoulders silhouette inside the viewport.

## Limitations

Lip articulation remains driven by the remote audio RMS envelope and coarse spectral vowel-shape estimate. This is automatic audio-reactive lip motion, not phoneme-aligned viseme tracking. Browser/WebGL visual verification and a full Next.js production build must still be run in the user's deployment environment.
