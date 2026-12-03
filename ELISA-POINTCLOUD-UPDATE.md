# Elisa point-cloud update

This update modifies the portrait already used by the Elisa assistant. It does not add a separate character page or replace Elisa with the Noa GLB model.

- The active `public/elisa-portrait.html` samples the bundled `public/elisa-reference.jpg` and renders exactly 66,000 photo-derived portrait particles, plus a small atmospheric dust layer.
- The face and bust remain based on the supplied Elisa image; no generic face, stock model, or unrelated character is layered over it.
- The portrait assembles over 2.6 seconds, with the loader remaining until the assembly has completed.
- Cursor-driven head response and point lighting, idle head sway, blinking, the diagonal light sweep, dust, grain, and the local clock remain in the portrait.
- The active `JarvisOrb.tsx` iframe URL uses `v=17` to avoid stale cached portrait code. Its existing `elisa-level` voice-level message bridge and the original `app/page.tsx` integration are preserved.

## Validation

The inline portrait JavaScript passed `node --check`. Static checks confirmed the original `JarvisOrb` page integration, voice-level bridge, iframe visibility classes, and required Elisa portrait assets are present. A live browser/WebGL run is environment-dependent and should be checked in Chrome or Edge on the deployment machine.
