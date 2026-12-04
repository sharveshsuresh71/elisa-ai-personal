# Elisa AI Personal Assistant — repair notes

## Primary page

`elisa-living.html` is the primary implementation repaired in this archive. It is the only supplied page containing the `FS_MESH`, `DEFORM`, `VS_PART`, `step()`, `frame()`, and `S.render` architecture described in the repair request. The other HTML pages are preserved unchanged as alternate experiments.

## Rendering architecture found

- `VS_MESH` + `FS_MESH`: draw the portrait mesh and its portrait/depth textures.
- `DEFORM`: shared vertex-shader helper used by the mesh and particle vertex shader.
- `VS_PART` + `FS_PART`: draw the 220,000 portrait-coloured particles.
- `VS_DUST` + `FS_DUST`: draw the additional 220 dust particles.
- `step()` and `frame()`: update voice level/assistant state and render each frame.
- `pointermove` / `pointerleave`: previously updated shared pointer values that fed the head pose and lighting.

The old `frame()` generated animated yaw, pitch, roll, and nod values. The old `DEFORM` also changed the jaw, brows, and hair. All of those portrait transforms have been removed from the active page. Voice activity continues to drive the existing particle ambience; it no longer deforms the face.

## Repairs

1. Corrected the portrait canvas to the supplied matte/depth dimensions: **1200 × 1308**.
2. Kept the depth map at its native matching size and normalized the **1327 × 1440** hair mask to the portrait UV canvas using aspect-preserving cover fitting (a tiny centered horizontal crop rather than stretching).
3. Repaired the `at()` pixel indexing so the matte, depth, and normalized hair arrays all use the same 1200 × 1308 stride.
4. Preserved the 220,000 portrait particles and 220 dust particles.
5. Kept the static depth relief and weak-perspective calculation, but removed all yaw/pitch/roll/nod, jaw, brow, hair-strand, and pointer-driven portrait deformation.
6. Added a separate `eyeTracking` state with normalized pointer targets and delta-time exponential smoothing. The pointer updates only the `uGaze` fragment-shader uniform. Pointer leave returns the target gaze to the centre.
7. Added subtle iris/pupil-region texture displacement at measured positions from the supplied cutout: viewer-left approximately (583, 442), viewer-right approximately (770, 415), in the 1200 × 1308 texture coordinate system. Maximum shader displacement is deliberately small.
8. Applied a restrained lighting lift in the existing depth-lighting shader. No additional gamma conversion was introduced.
9. Preserved the other HTML experiments, `three.min.js`, FBX model, original images, favicon, and preview asset.

## Windows startup

This archive is a static HTML/WebGL project. The supplied archive does not contain a `package.json`, build script, README, `.env`, desktop/Electron shell, or a separate LiveKit client. The primary page does not import Three.js; `three.min.js` and the FBX file are retained as original project assets.

1. Extract the ZIP.
2. Open PowerShell in the extracted `public` folder (the folder containing `elisa-living.html`).
3. Start a local server:

   ```powershell
   py -m http.server 8000
   ```

   If the Python launcher is unavailable but Python is installed:

   ```powershell
   python -m http.server 8000
   ```

4. Open `http://localhost:8000/elisa-living.html` in Chrome or Edge.
5. Move the pointer left, right, up, down, and diagonally. The eyes should follow smoothly. Move the pointer outside the page/window to return the gaze to centre.
6. Use the on-page Idle / Listening / Speaking controls to exercise the existing assistant demo. The Mic control requires browser microphone permission and a secure context; `localhost` is treated as secure by modern browsers.
7. Press `Ctrl+C` in PowerShell to stop the server.

No `npm install` step is required for this supplied static page. Do not create or overwrite an `.env` file for this archive; none was included.

## Verification performed

- Confirmed the ZIP contents and inspected all supplied image dimensions.
- Confirmed that the repaired primary HTML's inline JavaScript passes `node --check`.
- Confirmed that the other HTML files and original assets remain in the project. JSON import-map blocks in two alternate HTML files were not treated as JavaScript during syntax checking.
- Checked that the primary page's WebGL program uniform lists match the uniforms it actively uses.
- Attempted a headless Chromium run with software WebGL, but the execution environment could not initialize a GPU/WebGL context. Therefore actual GLSL compilation, rendered appearance, pointer-driven eye movement, and runtime performance remain **unverified in a real browser**. Please perform the browser check on Windows using the steps above.

## Limitations

- Eye centres are measured from the supplied raster portrait and the movement is intentionally conservative. Because this environment could not run the WebGL page, final visual calibration of the iris mask and movement amplitude still needs a Windows browser check.
- The supplied archive contains a microphone-driven demo API but no separate LiveKit, Electron/desktop, or backend source. Those components cannot be tested or restored from files that were not included.

## Follow-up particle coverage and colour correction

Based on the Windows browser screenshot, the particle cloud had visible gaps over the crown and below the neck, plus a colour mismatch against the solid portrait. The follow-up repair in `elisa-living.html`:

- Replaced the single global rejection sampler (which down-weighted much of the portrait) with five alpha-silhouette sampling bands from crown through lower shoulders. The total remains exactly 220,000 portrait particles, with the band quotas proportional to valid matte pixels so every vertical region receives coverage.
- Includes semi-transparent hair and garment edge pixels down to alpha 64, retaining each sampled pixel's alpha as a per-particle attribute.
- Changed the particle attribute layout to carry source alpha separately and updated the WebGL stride/attribute offsets accordingly.
- Removed the dark-hair whitening and moving sweep tint. Particle RGB now comes directly from the corresponding matte pixel, avoiding a separate warm/white colour treatment.
- Removed the erroneous vertical fade that suppressed the lower part of the portrait. The transparent matte now defines the natural lower silhouette; the existing left-edge fade remains subtle.

The JavaScript syntax check passes after these changes. Real-browser WebGL rendering and visual calibration still require a Windows Chrome/Edge test because this environment cannot initialize a GPU context.


## Particle coverage refinement (2026-12-03)

- Raised the particle budget from 220,000 to 120,000. This is a quality target, not an unlimited value; actual smoothness depends on the user's GPU.
- Replaced vertical-band random sampling with 40px spatial tiles. Each occupied tile receives a quota based on its alpha coverage and a regional weight, preventing sparse crown/shoulder zones from being starved.
- Increased sampling weight for the crown and lower neck/shoulder region.
- Reduced sampling and opacity over the central face so the eyes, nose and lips remain readable.
- Reduced point size and particle drift to reduce facial shimmer.
- Particle RGB continues to come directly from the original matte pixels without synthetic tinting.

Validation boundary: JavaScript syntax and ZIP integrity can be checked offline. Actual WebGL rendering, eye tracking, and visual particle balance require a browser/GPU run on the target Windows machine. The supplied portrait is a single flattened image; true phoneme-accurate lip articulation requires a mouth rig or segmented upper/lower lip and mouth-interior assets, which are not present in the archive.


## Particle-density / clarity pass

- Raised the live portrait particle buffer to **220,000** points (not capped at 66,000).
- Increased face-region sampling so the eyes, nose, lips, cheeks and jaw retain enough spatial detail.
- Kept neck and shoulder sampling intentionally lighter to preserve a clean head-and-shoulders silhouette.
- Increased particle visibility modestly and kept point sizes fine to avoid a noisy, chunky or over-bright face.
- Increased ambient dust from 220 to 320 points.
