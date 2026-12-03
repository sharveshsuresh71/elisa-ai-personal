# Elisa particle portrait update

The portrait page is `public/elisa-portrait.html`. It samples the local `public/elisa-reference.jpg` image into an ivory-white WebGL point cloud; the photograph is not displayed as a page image or texture overlay. The point cloud is constrained to a head, neck and upper-torso silhouette, with extra sampling weight around facial landmarks.

The scene uses a dark moss-black background, a soft point glow, subtle dust, cursor lighting, a small dotted visor accent, a small botanical sprig, and a browser-local digital date/time HUD. The eye-region particles animate through a periodic blink; only particles tagged as head particles respond to cursor yaw, leaving the chest stationary.

No external image, model, CDN, FBX, or MCP control is added by this portrait page. Existing voice and gesture controls in the main application are preserved.
