# Elisa live portrait + orb view fix

- Elisa's portrait iframe stays mounted when hidden, so showing it again does not restart the WebGL particle build.
- The desktop layout keeps Elisa in a left pane and the live Three.js orb in a right pane. Hiding Elisa expands the orb to the full viewport.
- The portrait now has a subtle autonomous head sway and breathing motion, with pointer-driven gaze and periodic blinking.
- The portrait animation resumes after the browser tab becomes visible again.
- Both the portrait and orb remain independently animated; the portrait is not a static image overlay.

Run `npm ci`, `npm run build`, then `npm run dev` to test locally.
