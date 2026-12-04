ELISA LIVE PORTRAIT LIP-SYNC FIX
================================

Correct runtime path
--------------------
The deployed home page renders components/JarvisOrb.tsx, which embeds
public/elisa-portrait.html. It does not embed public/elisa-living.html.

Changes
-------
1. lib/useVoiceAgent.ts now measures the incoming LiveKit remote audio track
   using time-domain RMS instead of averaging FFT frequency bins. This produces
   a stronger, speech-correlated 0..1 envelope. The analyser AudioContext is
   also created/unlocked from the TALK button gesture to avoid autoplay policy
   suspending it before the remote track arrives.
2. public/elisa-portrait.html now assigns a soft mouth-region mask to particles
   sampled from the supplied elisa-cutout.png. Upper and lower lip particles
   move in opposite directions, with a small forward lip movement and a subtle
   chin response. The cheeks and rest of the head remain stable.
3. Voice-driven mouth articulation remains enabled when the operating system
   requests reduced motion. Reduced motion still suppresses ambient movement.
4. components/JarvisOrb.tsx now uses iframe cache key v25 and replays the latest
   voice level after the portrait iframe loads, so an early postMessage is not
   lost.

Validation
----------
The portrait module JavaScript passed `node --check`.
The archive excludes .git, node_modules, and build caches.
A full Next.js build and actual LiveKit/WebGL browser playback were not run in
this environment because project dependencies and the user's LiveKit Cloud
credentials are not available here. Run npm ci, npm run build, and test by
clicking TALK TO ELISA in the deployed app.
