# Elisa v36 repair notes

This update is based on the supplied v35 project and preserves its existing portrait assets, 500,000-point renderer, voice agent, UI, and application structure.

## Changes
- Recalibrated the lip mask to the supplied `public/elisa-cutout.png` (1200x1308). The v35 mask centre was at y=628 while the visible lip centre is approximately y=602, so much of the actual lip surface was outside the animated mask.
- Increased the small lip-only separation while keeping the jaw, cheeks, head, neck, and shoulders static.
- Reduced point size modestly and tightened the point-edge falloff to make the particle cloud crisper and less hazy.
- Disabled grain and scanline overlays in portrait mode; retained the rest of the UI styling.
- Updated the iframe cache-busting version to v36.

## Important limitation
The current voice client derives mouth opening from the actual remote audio waveform (RMS envelope). It does not receive time-aligned phoneme/viseme events from ElevenLabs, so this is audio-reactive lip movement, not guaranteed phoneme-accurate lip-sync. The mouth mask and movement should be visually checked in the browser against live speech before calling it finished.

## Validation
The ZIP archive structure and file integrity are checked. A browser/WebGL/LiveKit runtime test is not available in this environment; test `npm run build`, then connect Elisa and verify the mouth while speaking.
