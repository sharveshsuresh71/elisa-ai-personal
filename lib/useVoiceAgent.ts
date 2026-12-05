"use client";

import { useCallback, useRef, useState } from "react";
import {
  Room,
  RoomEvent,
  Track,
  createLocalAudioTrack,
  type RemoteAudioTrack,
  type RemoteParticipant,
  type RemoteTrackPublication,
} from "livekit-client";

export type VoiceState = "idle" | "connecting" | "connected" | "error";

interface UseVoiceAgentOpts {
  onTranscript?: (text: string, speaker: "you" | "elisa") => void;
  /** Called every animation frame with a 0..1 level while ELISA is speaking (0 when silent). */
  onVoiceLevel?: (level: number, articulation?: { open: number; wide: number; round: number }) => void;
}

export function useVoiceAgent(opts: UseVoiceAgentOpts = {}) {
  const roomRef = useRef<Room | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const analyserRafRef = useRef<number | null>(null);
  const onVoiceLevelRef = useRef(opts.onVoiceLevel);
  onVoiceLevelRef.current = opts.onVoiceLevel;
  const onTranscriptRef = useRef(opts.onTranscript);
  onTranscriptRef.current = opts.onTranscript;

  const [state, setState] = useState<VoiceState>("idle");
  const [error, setError] = useState<string | null>(null);
  const [elisaSpeaking, setElisaSpeaking] = useState(false);

  const stopLevelMeter = useCallback(() => {
    if (analyserRafRef.current !== null) {
      cancelAnimationFrame(analyserRafRef.current);
      analyserRafRef.current = null;
    }
    onVoiceLevelRef.current?.(0);
  }, []);

  const attachLevelMeter = useCallback(
    (track: RemoteAudioTrack) => {
      const mediaStream = new MediaStream([track.mediaStreamTrack]);
      const audioCtx = audioCtxRef.current ?? new AudioContext();
      audioCtxRef.current = audioCtx;
      if (audioCtx.state === "suspended") void audioCtx.resume();

      const source = audioCtx.createMediaStreamSource(mediaStream);
      const analyser = audioCtx.createAnalyser();
      // Time-domain RMS follows the actual voice waveform much more reliably
      // than averaging FFT bins (which often produces an almost-zero value).
      analyser.fftSize = 512;
      analyser.smoothingTimeConstant = 0.48;
      source.connect(analyser);

      const samples = new Float32Array(analyser.fftSize);
      const spectrum = new Uint8Array(analyser.frequencyBinCount);
      let envelope = 0;

      const tick = () => {
        analyser.getFloatTimeDomainData(samples);
        analyser.getByteFrequencyData(spectrum);
        let energy = 0;
        for (let i = 0; i < samples.length; i++) energy += samples[i] * samples[i];
        const rms = Math.sqrt(energy / samples.length);

        // A low noise gate plus gain makes quiet consonants visible to the
        // portrait. Attack is quicker than release so the mouth follows speech
        // without jittering between individual waveform peaks.
        const target = Math.max(0, Math.min(1, (rms - 0.0005) * 52));
        const delta = target - envelope;
        // Fast attack and smooth release: preserve syllables without waveform chatter.
        envelope += delta * (delta > 0 ? 0.68 : 0.20);
        // Spectral bands add a lightweight vowel-shape estimate to the RMS mouth envelope.
        const bandMean = (from: number, to: number) => {
          let sum = 0; const end = Math.min(to, spectrum.length);
          for (let i = from; i < end; i++) sum += spectrum[i];
          return end > from ? sum / (end - from) / 255 : 0;
        };
        const low = bandMean(2, 10), mid = bandMean(10, 48), high = bandMean(48, 150);
        const total = low + mid + high + 0.0001;
        const lowRatio = low / total, midRatio = mid / total, highRatio = high / total;
        const open = Math.max(0, Math.min(1, lowRatio * 0.65 + midRatio * 1.05 + highRatio * 0.22));
        const wide = Math.max(0, Math.min(1, midRatio * 1.35 + highRatio * 0.55));
        const round = Math.max(0, Math.min(1, lowRatio * 1.45 + midRatio * 0.18));
        onVoiceLevelRef.current?.(envelope, { open, wide, round });
        analyserRafRef.current = requestAnimationFrame(tick);
      };
      tick();
    },
    [],
  );

  const disconnect = useCallback(() => {
    stopLevelMeter();
    roomRef.current?.disconnect();
    roomRef.current = null;
    setState("idle");
    setElisaSpeaking(false);
  }, [stopLevelMeter]);

  const connect = useCallback(async () => {
    if (roomRef.current) return;
    setState("connecting");
    setError(null);

    try {
      // Unlock the analyser AudioContext directly inside the TALK button gesture.
      // Creating it later from TrackSubscribed can be blocked by autoplay policy.
      const audioCtx = audioCtxRef.current ?? new AudioContext();
      audioCtxRef.current = audioCtx;
      if (audioCtx.state === "suspended") await audioCtx.resume();

      const res = await fetch("/api/token");
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Failed to fetch token");

      const room = new Room({
        adaptiveStream: true,
        dynacast: true,
      });
      roomRef.current = room;

      // Keep a private, browser-local transcript archive for continuity between visits.
      room.on(RoomEvent.TranscriptionReceived, (...args: any[]) => {
        const segments = args[0] as Array<{ text?: string; final?: boolean }>;
        const participant = args[1] as RemoteParticipant | undefined;
        const text = Array.isArray(segments)
          ? segments.filter((segment) => segment?.text && segment.final !== false).map((segment) => segment.text).join(" ").trim()
          : "";
        if (text) onTranscriptRef.current?.(text, participant && !participant.isLocal ? "elisa" : "you");
      });

      // Must be called from the button gesture so Chrome/Safari allow remote
      // LiveKit audio to play immediately when ELISA publishes her first reply.
      void room.startAudio().catch((err) => {
        console.warn("[ELISA] audio unlock failed; browser may require a second click", err);
      });

      room.on(
        RoomEvent.TrackSubscribed,
        (track, _pub: RemoteTrackPublication, participant: RemoteParticipant) => {
          // ELISA (the agent) is the only other participant publishing audio.
          if (track.kind === Track.Kind.Audio && !participant.isLocal) {
            const el = track.attach();
            el.autoplay = true;
            el.setAttribute("playsinline", "true");
            el.volume = 1;
            el.setAttribute("aria-hidden", "true");
            document.body.appendChild(el);
            void el.play().catch((err) => {
              console.warn("[ELISA] remote audio play was blocked", err);
              void room.startAudio().catch(() => undefined);
            });
            attachLevelMeter(track as RemoteAudioTrack);
          }
        },
      );

      room.on(RoomEvent.TrackUnsubscribed, (track) => {
        track.detach().forEach((el) => el.remove());
        if (track.kind === Track.Kind.Audio) stopLevelMeter();
      });

      room.on(RoomEvent.ActiveSpeakersChanged, (speakers) => {
        setElisaSpeaking(speakers.some((p) => !p.isLocal));
      });

      room.on(RoomEvent.Disconnected, () => {
        stopLevelMeter();
        roomRef.current = null;
        setState("idle");
        setElisaSpeaking(false);
      });

      await room.connect(data.url, data.token);

      console.log("[ELISA] LiveKit connected", { room: data.room, agent: data.agentName });

      const micTrack = await createLocalAudioTrack({
        echoCancellation: true,
        noiseSuppression: true,
        autoGainControl: true,
      });
      await room.localParticipant.publishTrack(micTrack);

      setState("connected");
    } catch (err) {
      console.error(err);
      roomRef.current?.disconnect();
      roomRef.current = null;
      setState("error");
      setError(
        err instanceof DOMException && err.name === "NotAllowedError"
          ? "MIC ACCESS DENIED"
          : "CONNECTION FAILED",
      );
    }
  }, [attachLevelMeter, stopLevelMeter]);

  return { state, error, elisaSpeaking, connect, disconnect };
}
