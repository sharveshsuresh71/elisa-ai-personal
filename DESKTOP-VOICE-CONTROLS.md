# ELISA desktop voice controls

## Run on Windows
1. Install Node.js 20+ (or the version required by the Next.js package).
2. Double-click `START-ELISA-DESKTOP.bat`.
3. Allow microphone access when Windows asks. Press **TALK TO ELISA** once to start listening.
4. Closing the window hides Elisa to the system tray. Use tray > Show Elisa, or `Ctrl+Shift+Space`. Quit from the tray menu.

## Supported spoken commands
- `Elisa, open Chrome` / `open Edge` / `open Notepad` / `open Calculator` / `open File Explorer` / `open VS Code` / `open Spotify` / `open Discord`
- `Elisa, open example.com` or `open YouTube and play [query]`
- `Elisa, roll fast` / `roll slow` / `rotate left` / `rotate right` / `stop rolling`
- `Elisa, blast` / `energy burst` / `join` / `merge` / `reset orb` / `zoom in` / `zoom out`

## Important limits
- This desktop companion is Windows-focused. App launching is deliberately allowlisted; unknown executable names are not run from speech text. Add apps to `APP_COMMANDS` in `electron/main.cjs` if needed.
- Voice listening starts only after you explicitly press Talk to Elisa and grant microphone permission. The tray companion keeps the renderer alive when its window is hidden; it does not secretly listen before permission or after Quit.
- In the normal Vercel/browser website, voice commands can open websites but cannot launch arbitrary installed desktop programs. The Electron companion provides that bridge.
- This project uses local IPC, not an MCP server.
