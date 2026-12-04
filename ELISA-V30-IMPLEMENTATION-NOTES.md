# Elisa V30 — Uniform Particle Body + Smooth Speech Motion

- Rebalanced the portrait from a fixed 54% face quota to uniform sampling across the complete transparent silhouette.
- Increased the point cloud to 500,000. This preserves approximately the previous face particle count while substantially increasing hair, neck, and shoulder coverage.
- Replaced the fixed camera distance with a portrait-bounds fit for both wide and narrow viewports, including a safety margin.
- Smoothed the audio envelope with slower release and softened the shader speech gate to reduce syllable-by-syllable snapping.
- Added temporal smoothing to vowel-shape controls.
- Tightened the lip mask to red lip pixels and increased the upper/lower lip separation range.
- Removed a duplicate `let last` declaration that prevented the portrait module from parsing.

## Validation

The inline module JavaScript syntax and ZIP integrity should be checked before release. A browser/WebGL runtime test and full Next.js build require the project's installed dependencies and a browser environment; do not treat static syntax validation as proof of visual correctness.
