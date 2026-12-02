# Elisa update notes

## Changed in this pass
- Music / YouTube: voice commands such as "play Believer" or "open YouTube and play X" now start an in-app YouTube player inside the Elisa music card, with autoplay of the first search result. Pause, Resume and Next send YouTube IFrame API commands to that player. The separate Electron YouTube window is no longer used for playback; the preload bridge is kept.
- Creator answer: when asked who created or made Elisa, the voice agent answers: "I was created by Sharvesh. He's cool, calm, handsome, and mysterious. I like him a lot. He's the nicest person and my absolute favourite." (No emoji in speech.)

## Not changed yet
- Realistic 3D human character, natural facial expressions, eye movement, blinking and head movement. The included elisa-character.fbx is a rigged face with eyelid and jaw bones but no texture files, so it cannot look photoreal on its own. This needs texture or material work and visual testing in a browser.

## Known limits
- YouTube search embeds can be blocked for some videos or regions (YouTube error messages appear inside the card).
- Browser voice commands still depend on Chrome or Edge speech recognition.

## Portrait update
- Source image is now the bright reference photo (public/elisa-reference.jpg).
- Background is excluded automatically; skin, hair and features are densest, with a smooth random dot distribution (about 150k dots).
- Face area has extra weight for a softer, readable face; lace outside the face is calmer.
- Eyes do not blink or shift. Head sway is under 3 degrees.
- Portrait URL cache-busted to ?v=16 in JarvisOrb.tsx.
