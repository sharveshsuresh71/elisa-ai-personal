# Elisa portrait / lip-sync deployment patch

This patch targets the actual deployed home page in this repository:
- `app/page.tsx` renders `components/JarvisOrb.tsx`
- `components/JarvisOrb.tsx` embeds `public/elisa-portrait.html` in an iframe
- `lib/useVoiceAgent.ts` measures the remote LiveKit audio track and posts the level to that iframe

## Changes
- Added a portrait-pixel mouth mask to the existing particle geometry.
- The upper and lower lip particles now separate subtly in response to the incoming LiveKit voice envelope.
- Added a restrained dark inner-mouth reveal during speech so the lips do not look like a rigid closed line.
- Changed the audio envelope to use remote-track waveform RMS with attack/release smoothing, rather than average FFT energy.
- Increased particle allocation to the face and reduced overall point size for a cleaner facial read.
- Bumped the portrait iframe URL to `v=25-lipsync` to avoid reusing a cached old portrait page.

## Deploy
Deploy the full project root as usual. Do not deploy only the `public` folder: the audio analyser lives in `lib/useVoiceAgent.ts`, and the parent-to-portrait message is sent by `components/JarvisOrb.tsx`.

The app's home route uses the portrait iframe above. The standalone HTML experiments are not the deployed home route.

## Validation
- Updated portrait module passed `node --check`.
- ZIP integrity checked after packaging.
- Actual LiveKit speech playback and WebGL shader compilation still need a browser test on the deployed environment.
