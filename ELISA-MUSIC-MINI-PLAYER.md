# Elisa YouTube Mini-player

## Voice commands
- `Elisa, play Believer`
- `Play [song name] on YouTube`
- `Open YouTube and play [song name]`
- `Pause the music`
- `Resume the music`
- `Next song`

When a play command is heard, Elisa shows a compact music card on the portrait dashboard and opens a small always-on-top YouTube window. Choose a video in that window to start playback. The main Elisa window and voice assistant remain running.

The player window is a compact YouTube search/player surface rather than an automatically selected track: selecting the correct result requires a user click because the project does not include a YouTube Data API key or a licensed music catalogue. Pause/resume/next commands are sent to the YouTube player when a video is playing.

The mini-player is available in the Electron desktop app. In a regular browser, the compact card appears and YouTube search opens in a new tab; browser security prevents the page from controlling a separate YouTube tab.
