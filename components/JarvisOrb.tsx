"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { createOrbScene, type OrbSceneApi } from "@/lib/orbScene";
import { HandTracker, type TrackerStatus } from "@/lib/handTracker";
import { useVoiceAgent } from "@/lib/useVoiceAgent";
import { getElisaMemories, saveElisaMemory, type ElisaMemoryEntry } from "@/lib/elisaMemory";

type CameraState = "off" | "starting" | "on" | "error";
type SpeechResultLike = { [index: number]: { transcript: string }; length: number };
type SpeechRecognitionEventLike = { results: ArrayLike<SpeechResultLike> };
type SpeechRecognitionLike = {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null;
  onerror: ((event: { error?: string }) => void) | null;
  onend: (() => void) | null;
  start(): void;
  stop(): void;
};
declare global {
  interface Window {
    elisaDesktop?: {
      openApp: (name: string) => Promise<{ ok: boolean; message?: string }>;
      openUrl: (url: string) => Promise<{ ok: boolean; message?: string }>;
      isDesktop: boolean;
      openYouTubeMini: (query: string) => Promise<{ ok: boolean; message?: string }>;
      controlYouTubeMini: (action: "pause" | "resume" | "next" | "close") => Promise<{ ok: boolean; message?: string }>;
    };
  }
}
type SpeechRecognitionWindow = Window & {
  SpeechRecognition?: new () => SpeechRecognitionLike;
  webkitSpeechRecognition?: new () => SpeechRecognitionLike;
};

const MODE_LABEL: Record<TrackerStatus["mode"], string> = {
  idle: "STANDBY",
  spin: "SPIN",
  zoom: "ZOOM",
};

export default function JarvisOrb() {
  const containerRef = useRef<HTMLDivElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const overlayRef = useRef<HTMLCanvasElement>(null);
  const sceneRef = useRef<OrbSceneApi | null>(null);
  const trackerRef = useRef<HandTracker | null>(null);
  const portraitRef = useRef<HTMLIFrameElement | null>(null);
  const portraitLevelRef = useRef(0);
  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);
  const commandModeRef = useRef(false);

  const [camera, setCamera] = useState<CameraState>("off");
  const [status, setStatus] = useState<TrackerStatus>({ hands: 0, mode: "idle" });
  const [error, setError] = useState<string | null>(null);
  const [portrait, setPortrait] = useState(true);
  const [orbNow, setOrbNow] = useState<Date | null>(null);
  const [memoryOpen, setMemoryOpen] = useState(false);
  const [memories, setMemories] = useState<ElisaMemoryEntry[]>([]);
  const [commandMessage, setCommandMessage] = useState("SAY: ELISA, ROLL FAST · OPEN YOUTUBE AND PLAY…");
  const [musicPlayer, setMusicPlayer] = useState<{ query: string; status: string; src?: string } | null>(null);
  const musicIframeRef = useRef<HTMLIFrameElement | null>(null);
  // Sends a YouTube IFrame API command to the in-page embedded player.
  const sendMusicCommand = useCallback((func: "playVideo" | "pauseVideo" | "nextVideo") => {
    musicIframeRef.current?.contentWindow?.postMessage(
      JSON.stringify({ event: "command", func, args: [] }),
      "https://www.youtube.com",
    );
  }, []);

  useEffect(() => {
    void getElisaMemories(40).then(setMemories).catch(() => undefined);
  }, []);

  useEffect(() => {
    const tick = () => setOrbNow(new Date());
    tick();
    const timer = window.setInterval(tick, 1000);
    return () => window.clearInterval(timer);
  }, []);

  const voice = useVoiceAgent({
    onTranscript: (text, speaker) => { void saveElisaMemory(text, speaker).then(() => getElisaMemories(40)).then(setMemories).catch((err) => console.warn("[ELISA] local memory archive unavailable", err)); },
    onVoiceLevel: (level, articulation) => {
      portraitLevelRef.current = level;
      sceneRef.current?.setVoiceLevel(level);
      portraitRef.current?.contentWindow?.postMessage({ type: "elisa-level", level }, window.location.origin);
      if (articulation) portraitRef.current?.contentWindow?.postMessage({ type: "elisa-articulation", value: articulation }, window.location.origin);
    },
  });

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;
    const scene = createOrbScene(container);
    sceneRef.current = scene;
    return () => {
      commandModeRef.current = false;
      recognitionRef.current?.stop();
      recognitionRef.current = null;
      trackerRef.current?.stop();
      trackerRef.current = null;
      voice.disconnect();
      scene.dispose();
      sceneRef.current = null;
    };
    // The scene is intentionally created once for this mounted page.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const stopGestures = useCallback(() => {
    trackerRef.current?.stop();
    trackerRef.current = null;
    setCamera("off");
    setStatus({ hands: 0, mode: "idle" });
  }, []);

  const startGestures = useCallback(async () => {
    const video = videoRef.current;
    const overlay = overlayRef.current;
    if (!video || !overlay || trackerRef.current) return;

    setCamera("starting");
    setError(null);
    const tracker = new HandTracker(video, overlay, {
      onRotate: (dt, dp) => sceneRef.current?.rotateBy(dt, dp),
      onZoom: (factor) => sceneRef.current?.zoomBy(factor),
      onStatus: setStatus,
    });
    trackerRef.current = tracker;

    try {
      await tracker.start();
      setCamera("on");
    } catch (err) {
      trackerRef.current = null;
      tracker.stop();
      setCamera("error");
      setError(
        err instanceof DOMException && err.name === "NotAllowedError"
          ? "CAMERA ACCESS DENIED"
          : "TRACKING INIT FAILED",
      );
    }
  }, []);

  const toggleGestures = useCallback(() => {
    if (trackerRef.current) stopGestures();
    else void startGestures();
  }, [startGestures, stopGestures]);

  const executeVoiceCommand = useCallback((spoken: string) => {
    const command = spoken.toLowerCase().replace(/^\s*(elisa[,:]?\s*)+/, "").trim();
    if (!command) return;

    if (/\b(stop|halt)\b.*\b(roll|spin|orb)\b|\bstop\s+rolling\b|\bstop\s+spinning\b/.test(command)) {
      sceneRef.current?.setAutoSpin(0); setCommandMessage("ORB ROTATION STOPPED"); return;
    }
    if (/\b(roll|spin|rotate)\b.*\b(fast|quick|faster)\b/.test(command)) {
      sceneRef.current?.setAutoSpin(2.7); setCommandMessage("ORB ROLLING · FAST"); return;
    }
    if (/\b(roll|spin|rotate)\b.*\b(slow|slowly|gentle)\b/.test(command)) {
      sceneRef.current?.setAutoSpin(0.55); setCommandMessage("ORB ROLLING · SLOW"); return;
    }
    if (/\b(rotate|turn|spin)\s+(left|counterclockwise)\b/.test(command)) {
      sceneRef.current?.setAutoSpin(-1.25); setCommandMessage("ORB ROTATING · LEFT"); return;
    }
    if (/\b(rotate|turn|spin)\s+(right|clockwise)\b/.test(command)) {
      sceneRef.current?.setAutoSpin(1.25); setCommandMessage("ORB ROTATING · RIGHT"); return;
    }
    if (/\b(blast|explode|burst|energy blast)\b/.test(command)) {
      sceneRef.current?.setAutoSpin(0); sceneRef.current?.blast(); setCommandMessage("ORB ENERGY BURST"); return;
    }
    if (/\b(join|merge|combine|reassemble)\b/.test(command)) {
      sceneRef.current?.setAutoSpin(0); sceneRef.current?.merge(); setCommandMessage("ORB COMPONENTS MERGING"); return;
    }
    if (/\b(reset|home)\b.*\b(orb|view)\b|\breset orb\b/.test(command)) {
      sceneRef.current?.setAutoSpin(0); sceneRef.current?.resetView(); setCommandMessage("ORB VIEW RESET"); return;
    }
    if (/\bzoom\s+in\b/.test(command)) { sceneRef.current?.zoomIn(); setCommandMessage("ORB ZOOMED IN"); return; }
    if (/\bzoom\s+out\b/.test(command)) { sceneRef.current?.zoomOut(); setCommandMessage("ORB ZOOMED OUT"); return; }

    const siteMatch = command.match(/\b(?:open|launch|go to|visit)\s+(?:the\s+)?(?:website\s+)?([a-z0-9.-]+\.[a-z]{2,})(?:\s|$)/i);
    const pauseMusic = /\b(pause|stop)\s+(the\s+)?(music|song|youtube|player)\b/.test(command);
    const resumeMusic = /\b(resume|continue|unpause)\s+(the\s+)?(music|song|youtube|player)\b/.test(command);
    const nextMusic = /\b(next|skip)\s+(song|track|music)\b/.test(command);
    if (pauseMusic || resumeMusic || nextMusic) {
      const action = pauseMusic ? "pause" : resumeMusic ? "resume" : "next";
      setMusicPlayer((current) => current ? { ...current, status: action === "pause" ? "PAUSED" : action === "resume" ? "RESUMING" : "SKIPPING" } : current);
      setCommandMessage(action === "pause" ? "MUSIC PAUSED" : action === "resume" ? "MUSIC RESUMED" : "NEXT TRACK");
      sendMusicCommand(action === "pause" ? "pauseVideo" : action === "resume" ? "playVideo" : "nextVideo");
      return;
    }
    const youtubeMatch = command.match(/\b(?:open|launch)\s+youtube\s*(?:and\s*)?(?:play|search\s+for)?\s*(.*)$/i)
      || command.match(/\bplay\s+(.+?)\s+on\s+youtube\b/i)
      || command.match(/^play\s+(.+)$/i)
      || command.match(/^search\s+youtube\s+for\s+(.+)$/i);
    if (youtubeMatch) {
      let query=(youtubeMatch[1]||"").trim();
      query=query.replace(/^(some|the song|song)\s+/i, "").replace(/\s+(please|now)$/i, "").trim();
      const trimmed = query.trim();
      if (!trimmed) {
        setMusicPlayer({ query: "YouTube", status: "SAY THE SONG NAME TO PLAY" });
        setCommandMessage("ELISA MUSIC PLAYER · SAY A SONG NAME");
        return;
      }
      // Embedded YouTube search playlist: starts the first result automatically in-app.
      const origin = typeof window !== "undefined" ? window.location.origin : "";
      const src = `https://www.youtube.com/embed?listType=search&list=${encodeURIComponent(trimmed)}&autoplay=1&enablejsapi=1&playsinline=1&origin=${encodeURIComponent(origin)}`;
      setMusicPlayer({ query: trimmed, status: "NOW PLAYING", src });
      setCommandMessage(`ELISA MUSIC PLAYER · ${trimmed.toUpperCase()}`);
      return;
    }
    if (siteMatch) {
      const host=siteMatch[1].toLowerCase(); const url=`https://${host}`;
      setCommandMessage(`OPENING WEBSITE · ${host.toUpperCase()}`);
      if (window.elisaDesktop?.isDesktop) void window.elisaDesktop.openUrl(url);
      else { const opened=window.open(url,"_blank","noopener,noreferrer"); if(!opened) window.location.assign(url); }
      return;
    }

    const appMatch=command.match(/\b(?:open|launch|start)\s+(?:the\s+)?([a-z0-9 ._-]+)$/i);
    if (appMatch) {
      const app=appMatch[1].trim().replace(/\s+(please|now)$/i, "");
      const appAliases: Record<string,string> = {
        "chrome":"chrome", "google chrome":"chrome", "browser":"chrome", "edge":"edge", "microsoft edge":"edge", "firefox":"firefox", "brave":"brave",
        "notepad":"notepad", "calculator":"calculator", "calc":"calculator", "file explorer":"explorer", "explorer":"explorer", "task manager":"taskmgr", "paint":"mspaint",
        "vs code":"code", "visual studio code":"code", "vscode":"code", "spotify":"spotify", "discord":"discord", "steam":"steam", "vlc":"vlc", "obs":"obs",
        "word":"word", "microsoft word":"word", "excel":"excel", "powerpoint":"powerpoint", "teams":"teams", "whatsapp":"whatsapp", "telegram":"telegram", "settings":"ms-settings:"
      };
      const target=appAliases[app];
      if (target && window.elisaDesktop?.isDesktop) {
        setCommandMessage(`LAUNCHING APP · ${app.toUpperCase()}`);
        void window.elisaDesktop.openApp(target).then(result => setCommandMessage(result.ok ? `OPENED · ${app.toUpperCase()}` : `COULD NOT OPEN · ${app.toUpperCase()}`));
      } else if (target) {
        const links: Record<string,string>={chrome:"https://www.google.com",edge:"https://www.microsoft.com/edge",spotify:"https://open.spotify.com",discord:"https://discord.com/app",code:"https://vscode.dev",notepad:"https://www.google.com/search?q=online+notepad",calculator:"https://www.google.com/search?q=calculator",explorer:"https://drive.google.com", "ms-settings:":"https://support.microsoft.com/windows"};
        const url=links[target]; setCommandMessage(`OPENING WEB ALTERNATIVE · ${app.toUpperCase()}`); window.open(url,"_blank","noopener,noreferrer");
      } else if (!target && ["google","github","chatgpt","gmail","youtube","whatsapp web"].includes(app)) {
        const site: Record<string,string>={google:"https://google.com",github:"https://github.com",chatgpt:"https://chatgpt.com",gmail:"https://mail.google.com",youtube:"https://youtube.com","whatsapp web":"https://web.whatsapp.com"};
        setCommandMessage(`OPENING · ${app.toUpperCase()}`);
        if(window.elisaDesktop?.isDesktop) void window.elisaDesktop.openUrl(site[app]); else window.open(site[app],"_blank","noopener,noreferrer");
      } else { setCommandMessage(`APP NOT IN LAUNCH LIST · ${app.toUpperCase()}`); }
      return;
    }
    setCommandMessage(`HEARD: ${spoken.toUpperCase().slice(0, 48)}`);
  }, []);

  const toggleVoiceCommands = useCallback(() => {
    if (commandModeRef.current) {
      commandModeRef.current = false;
      recognitionRef.current?.stop();
      recognitionRef.current = null;
      setCommandMessage("VOICE COMMANDS PAUSED");
      return;
    }

    const speechWindow = window as SpeechRecognitionWindow;
    const Recognition = speechWindow.SpeechRecognition || speechWindow.webkitSpeechRecognition;
    if (!Recognition) {
      setCommandMessage("VOICE COMMANDS REQUIRE CHROME OR EDGE");
      return;
    }

    const recognition = new Recognition();
    recognition.continuous = true;
    recognition.interimResults = false;
    recognition.lang = "en-US";
    recognition.onresult = (event) => {
      const last = event.results[event.results.length - 1];
      if (last?.[0]?.transcript) executeVoiceCommand(last[0].transcript);
    };
    recognition.onerror = (event) => {
      if (event.error && event.error !== "no-speech" && event.error !== "aborted") {
        setCommandMessage(`VOICE ERROR · ${event.error.toUpperCase()}`);
      }
    };
    recognition.onend = () => {
      if (commandModeRef.current && recognitionRef.current === recognition) {
        try { recognition.start(); } catch { /* a start may already be queued */ }
      }
    };
    recognitionRef.current = recognition;
    commandModeRef.current = true;
    setCommandMessage(window.elisaDesktop?.isDesktop ? "ELISA DESKTOP · BACKGROUND LISTENING" : "LISTENING · KEEP THIS TAB OPEN");
    try {
      recognition.start();
    } catch {
      commandModeRef.current = false;
      recognitionRef.current = null;
      setCommandMessage("MICROPHONE COULD NOT START");
    }
  }, [executeVoiceCommand]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      switch (e.key) {
        case "+":
        case "=": sceneRef.current?.zoomIn(); break;
        case "-":
        case "_": sceneRef.current?.zoomOut(); break;
        case "r":
        case "R": sceneRef.current?.resetView(); sceneRef.current?.setAutoSpin(0); break;
        case "g":
        case "G": toggleGestures(); break;
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [toggleGestures]);

  const cameraOn = camera === "on";
  const layoutClass = portrait ? "with-portrait" : "orb-only";

  return (
    <>
      <div ref={containerRef} className={`orb-root ${layoutClass}`} />

      <iframe
        ref={portraitRef}
        className={`portrait-frame${portrait ? " portrait-visible" : " portrait-hidden"}`}
        src="/elisa-portrait.html?v=31-stratified-particles-natural-face"
        title="Elisa live particle portrait"
        loading="eager"
        allow="autoplay"
        onLoad={() => {
          // Re-send the latest level after the iframe has finished loading;
          // messages sent before its document exists are otherwise discarded.
          portraitRef.current?.contentWindow?.postMessage(
            { type: "elisa-level", level: portraitLevelRef.current },
            window.location.origin,
          );
          portraitRef.current?.contentWindow?.postMessage(
            { type: "elisa-articulation", value: { open: 0.25, wide: 0.15, round: 0.1 } },
            window.location.origin,
          );
        }}
      />

      <div className={`overlay-vignette ${layoutClass}`} />
      <div className={`overlay-grain ${layoutClass}`} />
      <div className={`overlay-scanlines ${layoutClass}`} />
      <div className={`hud hud-title ${layoutClass}`}>E.L.I.S.A.</div>
      <div className={`orb-clock ${layoutClass}`} aria-label="Orb local date and time">
        <span className="orb-clock-time">{orbNow ? new Intl.DateTimeFormat(undefined, { hour: "2-digit", minute: "2-digit", second: "2-digit", hour12: false }).format(orbNow) : "--:--:--"}</span>
        <span className="orb-clock-date">{orbNow ? new Intl.DateTimeFormat(undefined, { weekday: "short", day: "2-digit", month: "short", year: "numeric" }).format(orbNow).toUpperCase() : "LOADING DATE"}</span>
        <span className="orb-clock-status">{portrait ? "ELISA SYSTEM · ONLINE" : "ORB SYSTEM · ONLINE"}</span>
      </div>
      <div className={`hud hud-hint ${layoutClass}`}>
        <div><span className="key">DRAG</span> spin&nbsp;&nbsp;<span className="key">SCROLL</span> zoom</div>
        {cameraOn ? (
          <div><span className="key">PINCH + MOVE</span> spin&nbsp;&nbsp;<span className="key">BOTH HANDS ± SPREAD</span> zoom</div>
        ) : (
          <div><span className="key">G</span> hand gestures&nbsp;&nbsp;<span className="key">R</span> reset&nbsp;&nbsp;<span className="key">+/−</span> zoom</div>
        )}
      </div>

      {musicPlayer && (
        <section className="elisa-mini-player" aria-label="Elisa music mini player">
          <div className="mini-player-topline"><span className="mini-player-live-dot" /> ELISA · MUSIC PLAYER
            <button type="button" className="mini-player-close" aria-label="Close music player" onClick={() => {
              setMusicPlayer(null);
            }}>×</button>
          </div>
          <div className="mini-player-track">{musicPlayer.query}</div>
          <div className="mini-player-status">{musicPlayer.status}</div>
          {musicPlayer.src && (
            <iframe
              key={musicPlayer.src}
              ref={musicIframeRef}
              src={musicPlayer.src}
              title={`YouTube player: ${musicPlayer.query}`}
              style={{ width: "100%", height: 170, border: 0, borderRadius: 10, marginTop: 8, background: "#000" }}
              allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
              referrerPolicy="strict-origin-when-cross-origin"
              allowFullScreen
            />
          )}
          <div className="mini-player-actions">
            <button type="button" onClick={() => { setMusicPlayer(current => current ? {...current,status:"PAUSED"}:current); sendMusicCommand("pauseVideo"); }}>Ⅱ Pause</button>
            <button type="button" onClick={() => { setMusicPlayer(current => current ? {...current,status:"PLAYING"}:current); sendMusicCommand("playVideo"); }}>▶ Resume</button>
            <button type="button" onClick={() => { setMusicPlayer(current => current ? {...current,status:"SKIPPING"}:current); sendMusicCommand("nextVideo"); }}>» Next</button>
          </div>
          <div className="mini-player-note">Playback runs inside Elisa. Use the voice commands or these buttons to control it.</div>
        </section>
      )}

      {memoryOpen && (
        <section className="elisa-memory-panel" aria-label="Elisa local memory archive">
          <div className="elisa-memory-heading">ELISA · MEMORY ARCHIVE <button type="button" onClick={() => setMemoryOpen(false)} aria-label="Close memory archive">×</button></div>
          <p className="elisa-memory-note">Saved privately in this browser on this device. Recent voice transcripts are shown below.</p>
          <div className="elisa-memory-list">
            {memories.length ? memories.slice(0, 16).map((entry) => (
              <article className="elisa-memory-entry" key={entry.id}>
                <span>{entry.speaker === "you" ? "YOU" : "ELISA"}</span>
                <p>{entry.text}</p>
                <time>{new Date(entry.createdAt).toLocaleString()}</time>
              </article>
            )) : <p className="elisa-memory-empty">No saved conversations yet. Connect to Elisa and start talking.</p>}
          </div>
        </section>
      )}

      <div className="hud hud-controls">
        <div className={`camera-panel${cameraOn ? " visible" : ""}`}>
          <video ref={videoRef} muted playsInline className="camera-video" />
          <canvas ref={overlayRef} width={208} height={156} className="camera-overlay" />
          <div className="camera-status">{status.hands > 0 ? `${status.hands} HAND${status.hands > 1 ? "S" : ""} · ${MODE_LABEL[status.mode]}` : "SHOW HANDS"}</div>
        </div>
        {error && <div className="hud-error">{error}</div>}
        <div className="hud-row">
          <button type="button" className="hud-btn" aria-pressed={memoryOpen} onClick={() => { void getElisaMemories(40).then(setMemories).catch(() => undefined); setMemoryOpen((open) => !open); }}>MEMORY · {memories.length}</button>
        </div>
        <div className="hud-row">
          <button type="button" className="hud-btn" aria-pressed={voice.state === "connected"} onClick={() => {
            if (voice.state === "connected") {
              if (commandModeRef.current) toggleVoiceCommands();
              voice.disconnect();
            } else {
              void voice.connect();
              if (!commandModeRef.current) toggleVoiceCommands();
            }
          }} disabled={voice.state === "connecting"}>
            {voice.state === "connecting" ? "CONNECTING…" : voice.state === "connected" ? (voice.elisaSpeaking ? "ELISA SPEAKING" : "ELISA LISTENING…") : "TALK TO ELISA"}
          </button>
        </div>
        {voice.error && <div className="hud-error">{voice.error}</div>}
        <div className="command-status" aria-live="polite">{commandMessage}</div>
        <div className="hud-row">
          <button type="button" className="hud-btn" aria-pressed={cameraOn} onClick={toggleGestures} disabled={camera === "starting"}>{camera === "starting" ? "INITIALIZING…" : cameraOn ? "GESTURES ON" : "GESTURES OFF"}</button>
        </div>
        <div className="hud-row">
          <button type="button" className="hud-btn" aria-pressed={portrait} onClick={() => setPortrait((v) => !v)}>{portrait ? "SHOW ORB" : "SHOW ELISA"}</button>
        </div>
        <div className="hud-row">
          <button type="button" className="hud-btn" onClick={() => sceneRef.current?.zoomIn()} aria-label="Zoom in">+</button>
          <button type="button" className="hud-btn" onClick={() => sceneRef.current?.zoomOut()} aria-label="Zoom out">−</button>
          <button type="button" className="hud-btn" onClick={() => { sceneRef.current?.setAutoSpin(0); sceneRef.current?.resetView(); }}>RESET</button>
        </div>
      </div>
    </>
  );
}
