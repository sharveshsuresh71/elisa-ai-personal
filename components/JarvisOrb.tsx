"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { createOrbScene, type OrbSceneApi } from "@/lib/orbScene";
import { HandTracker, type TrackerStatus } from "@/lib/handTracker";
import { useVoiceAgent } from "@/lib/useVoiceAgent";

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
  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);
  const commandModeRef = useRef(false);

  const [camera, setCamera] = useState<CameraState>("off");
  const [status, setStatus] = useState<TrackerStatus>({ hands: 0, mode: "idle" });
  const [error, setError] = useState<string | null>(null);
  const [portrait, setPortrait] = useState(true);
  const [voiceCommands, setVoiceCommands] = useState(false);
  const [commandMessage, setCommandMessage] = useState("VOICE COMMANDS READY");

  const voice = useVoiceAgent({
    onVoiceLevel: (level) => {
      sceneRef.current?.setVoiceLevel(level);
      portraitRef.current?.contentWindow?.postMessage({ type: "elisa-level", level }, window.location.origin);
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
      sceneRef.current?.setAutoSpin(0);
      setCommandMessage("ORB ROTATION STOPPED");
      return;
    }
    if (/\b(roll|spin|rotate)\b.*\b(fast|quick|faster)\b/.test(command)) {
      sceneRef.current?.setAutoSpin(2.7);
      setCommandMessage("ORB ROLLING · FAST");
      return;
    }
    if (/\b(roll|spin|rotate)\b.*\b(slow|slowly|gentle)\b/.test(command)) {
      sceneRef.current?.setAutoSpin(0.55);
      setCommandMessage("ORB ROLLING · SLOW");
      return;
    }
    if (/\b(reset|home)\b.*\b(orb|view)\b|\breset orb\b/.test(command)) {
      sceneRef.current?.setAutoSpin(0);
      sceneRef.current?.resetView();
      setCommandMessage("ORB VIEW RESET");
      return;
    }
    if (/\bzoom\s+in\b/.test(command)) {
      sceneRef.current?.zoomIn();
      setCommandMessage("ORB ZOOMED IN");
      return;
    }
    if (/\bzoom\s+out\b/.test(command)) {
      sceneRef.current?.zoomOut();
      setCommandMessage("ORB ZOOMED OUT");
      return;
    }

    const playMatch = command.match(/\b(?:open|launch)\s+youtube\s*(?:and\s*)?(?:play|search\s+for)?\s*(.*)$/i)
      || command.match(/\bplay\s+(.+?)\s+on\s+youtube\b/i);
    if (playMatch) {
      let query = (playMatch[1] || "").trim().replace(/^(this|it|something)$/i, "");
      const url = query
        ? `https://www.youtube.com/results?search_query=${encodeURIComponent(query)}`
        : "https://www.youtube.com/";
      setCommandMessage(query ? `OPENING YOUTUBE · ${query.toUpperCase()}` : "OPENING YOUTUBE");
      const opened = window.open(url, "_blank", "noopener,noreferrer");
      if (!opened) window.location.assign(url);
      return;
    }

    setCommandMessage(`HEARD: ${spoken.toUpperCase().slice(0, 48)}`);
  }, []);

  const toggleVoiceCommands = useCallback(() => {
    if (commandModeRef.current) {
      commandModeRef.current = false;
      recognitionRef.current?.stop();
      recognitionRef.current = null;
      setVoiceCommands(false);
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
    setVoiceCommands(true);
    setCommandMessage("LISTENING FOR ORB / YOUTUBE COMMANDS");
    try {
      recognition.start();
    } catch {
      commandModeRef.current = false;
      recognitionRef.current = null;
      setVoiceCommands(false);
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

      {portrait && (
        <iframe
          ref={portraitRef}
          className="portrait-frame"
          src="/elisa-portrait.html?v=8"
          title="Elisa particle portrait"
          loading="eager"
          allow="autoplay"
        />
      )}

      <div className={`overlay-vignette ${layoutClass}`} />
      <div className={`overlay-grain ${layoutClass}`} />
      <div className={`overlay-scanlines ${layoutClass}`} />
      <div className={`hud hud-title ${layoutClass}`}>E.L.I.S.A.</div>
      <div className={`hud hud-hint ${layoutClass}`}>
        <div><span className="key">DRAG</span> spin&nbsp;&nbsp;<span className="key">SCROLL</span> zoom</div>
        {cameraOn ? (
          <div><span className="key">PINCH + MOVE</span> spin&nbsp;&nbsp;<span className="key">BOTH HANDS ± SPREAD</span> zoom</div>
        ) : (
          <div><span className="key">G</span> hand gestures&nbsp;&nbsp;<span className="key">R</span> reset&nbsp;&nbsp;<span className="key">+/−</span> zoom</div>
        )}
      </div>

      <div className="hud hud-controls">
        <div className={`camera-panel${cameraOn ? " visible" : ""}`}>
          <video ref={videoRef} muted playsInline className="camera-video" />
          <canvas ref={overlayRef} width={208} height={156} className="camera-overlay" />
          <div className="camera-status">{status.hands > 0 ? `${status.hands} HAND${status.hands > 1 ? "S" : ""} · ${MODE_LABEL[status.mode]}` : "SHOW HANDS"}</div>
        </div>
        {error && <div className="hud-error">{error}</div>}
        <div className="hud-row">
          <button type="button" className="hud-btn" aria-pressed={voice.state === "connected"} onClick={voice.state === "connected" ? voice.disconnect : () => void voice.connect()} disabled={voice.state === "connecting"}>
            {voice.state === "connecting" ? "CONNECTING…" : voice.state === "connected" ? (voice.elisaSpeaking ? "ELISA SPEAKING" : "LISTENING…") : "TALK TO ELISA"}
          </button>
        </div>
        {voice.error && <div className="hud-error">{voice.error}</div>}
        <div className="hud-row">
          <button type="button" className="hud-btn" aria-pressed={voiceCommands} onClick={toggleVoiceCommands}>{voiceCommands ? "VOICE COMMANDS ON" : "VOICE COMMANDS OFF"}</button>
        </div>
        <div className="command-status" aria-live="polite">{commandMessage}</div>
        <div className="hud-row">
          <button type="button" className="hud-btn" aria-pressed={cameraOn} onClick={toggleGestures} disabled={camera === "starting"}>{camera === "starting" ? "INITIALIZING…" : cameraOn ? "GESTURES ON" : "GESTURES OFF"}</button>
        </div>
        <div className="hud-row">
          <button type="button" className="hud-btn" aria-pressed={portrait} onClick={() => setPortrait((v) => !v)}>{portrait ? "HIDE ELISA" : "SHOW ELISA"}</button>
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
