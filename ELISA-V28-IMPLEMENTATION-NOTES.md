# Elisa V28 — Living Face + Local Memory Archive

Built on the V27 dense portrait project. Existing portrait assets, branding, LiveKit connection, and creator identity are preserved.

## Implemented in this update
- Independent iris/pupil particle gaze response to pointer movement, separate from head rotation.
- Soft periodic blink animation applied to eye-region particles.
- Audio-driven mouth articulation: incoming LiveKit voice RMS controls mouth opening, while low/mid/high spectral bands estimate open, wide, and rounded vowel shapes. This is a lightweight audio-derived viseme approximation, not phoneme-perfect viseme alignment.
- Smoother head tracking, subtle idle head motion, camera parallax, and very restrained camera breathing/zoom.
- Reduced film-grain overlay and smaller/tighter particle rendering to soften the grainy appearance while retaining the dense cloud.
- Browser-local IndexedDB transcript archive. The MEMORY button opens the latest saved voice transcripts across visits on the same browser/device.

## Memory limitations (important)
The archive stores recognized conversation transcript segments locally. It does not yet extract durable personal facts, automatically inject old memories into the agent's context, synchronize between devices, or provide cloud backup. The agent instructions explicitly prohibit claiming those capabilities.

## Validation
- Inline portrait JavaScript extracted and passed `node --check`.
- ZIP integrity checked after packaging.
- A full Next.js/TypeScript build and browser/WebGL visual test were not run in this environment because project dependencies are not installed here. Run `npm install` (or the project's documented install command) and `npm run build` locally before deployment.
