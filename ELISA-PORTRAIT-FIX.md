# Elisa portrait fix

This update replaces the old CDN-dependent portrait page with a self-contained WebGL point renderer.

## Files changed
- `public/elisa-portrait.html` — self-contained WebGL renderer, dark moss-black background, ivory-white particle portrait, head-only cursor motion, real image-load/error feedback, and no external Three.js CDN.
- `public/elisa-reference.jpg` — the supplied portrait reference used as the particle source. It is sampled into points; the photo is not displayed as an image.
- `components/JarvisOrb.tsx` — portrait iframe now uses a cache-busting URL and a dark fallback background.

## Replace and deploy
1. Extract the complete ZIP.
2. Replace the old project folder with this extracted `elisa-ai-personal` folder (keep your own `.env` values; copy them into the new folder if you have any).
3. From the project folder run `npm ci` and then `npm run build`.
4. Push the project to GitHub and redeploy on Vercel.
5. Open `/elisa-portrait.html` directly once. Then open the main app and press **ELISA PORTRAIT**.
6. Hard-refresh with `Ctrl + Shift + R`.

The portrait is built from approximately 66,000 glowing ivory points on a dark background. The head points respond to cursor movement; chest/shoulder points stay fixed.
