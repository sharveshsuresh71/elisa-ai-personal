# Elisa animation fix — notes

## Files
- `Elisa-standalone.html` — double-click to open. All images are inside it.
- `public/elisa-living.html` + `elisa-matte.png`, `elisa-depth.png`, `elisa-hair.png` — the same page for your website. Serve over http(s). Add `?clean` to hide the demo buttons.

## What was wrong in the files you uploaded
- `elisa-cutout.png` was not a cutout. The grey-white backdrop was still opaque (52% of pixels). The dots filled a rectangle and read as a blob. `elisa-matte.png` is a real cutout, built from the depth silhouette. The white halo at the hair edge is also removed.
- `ELISA.html` coloured dots by brightness only, tinted them green-grey and drew them additively. That is what produced the white mesh and the lost skin tone. The new page keeps every pixel's own colour and uses normal blending.
- In `elisa-live.html` the voice level only changed the brightness of background dust. Nothing on the face moved with speech.
- Several variants shared one head weight that ran into the chest, so the "chest breath" moved the torso.

## What changed (your 5 problems)
1. Static face: a 3D relief mesh plus 52k floating particles that drift continuously, including when silent.
2. White blob: true colours, solid opaque photo layer, particles never lifted on bright skin.
3. Voice: level goes through a fast-attack and slow-release envelope, then a critically damped spring. It drives the jaw, lips, brows, a soft mouth-shadow, a ripple through the particles and a tiny nod. It cannot jump.
4. Dim: lighting never goes below 0.92x and nothing is drawn over the face.
5. Body: all motion is multiplied by a head mask that is 0 below the neck. Measured: torso changes about 0.3/255 between frames, the head about 7/255 (this measures pixel change, not a mathematical guarantee).

## Hooking up the voice (LiveKit)
```js
// agent's audio track → drives the face. Auto-switches idle ⇄ speaking.
room.on('trackSubscribed', (track) => {
  if (track.kind === 'audio') elisa.attachTrack(track.mediaStreamTrack, { mode: 'speaking' });
});
// user's mic → "listening" reactions
elisa.attachTrack(localMicTrack.mediaStreamTrack, { mode: 'listening' });
```
If Elisa is in an iframe, use `iframe.contentWindow.postMessage({type:'elisa-level', level:0.6, state:'speaking'}, '*')`.
Do not attach the same audio to a second visible player, because the analyser is silent and adds no echo.

## Creator identity (the page only covers the visual half)
This page now says "Created by Sharvesh" and has `<meta name="author" content="Sharvesh">`. What she SAYS comes from the agent's instructions, which are not in this zip. Add to the agent's system prompt, then redeploy:
> You are Elisa, created by Sharvesh. If asked who made you, say Sharvesh created you. You may mention that you run on third-party AI technology, but never say OpenAI or any other company created you.

## Not verified here
The agent code, `.env`, LiveKit config and the cloud deployment were not in the zip. The voice link was tested with simulated levels, not a live LiveKit call.
