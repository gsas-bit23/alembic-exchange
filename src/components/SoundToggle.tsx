'use client';
// Header sound toggle (Req 6.5, 6.8): off by default every session, exposes
// state via aria-pressed, and plays a procedural Web Audio drone capped at
// MAX_VOLUME. The AudioContext is created lazily on the first click so we
// respect browser autoplay policies and never touch Web Audio during render.
import { useCallback, useEffect, useRef, useState } from 'react';
import {
  createAmbientDrone,
  DEFAULT_VOLUME,
  FADE_SECONDS,
  getAudioContextCtor,
  type AmbientDrone,
} from '@/lib/ambientAudio';

export const SOUND_TOGGLE_LABEL = 'Ambient sound';

export function SoundToggle() {
  const [on, setOn] = useState(false);
  // Assume support until checked after mount (avoids hydration mismatch).
  const [supported, setSupported] = useState(true);
  const ctxRef = useRef<AudioContext | null>(null);
  const droneRef = useRef<AmbientDrone | null>(null);
  const suspendTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    if (!getAudioContextCtor()) setSupported(false);
  }, []);

  useEffect(
    () => () => {
      if (suspendTimer.current) clearTimeout(suspendTimer.current);
      droneRef.current?.dispose();
      droneRef.current = null;
      const ctx = ctxRef.current;
      ctxRef.current = null;
      if (ctx && ctx.state !== 'closed') void ctx.close().catch(() => {});
    },
    [],
  );

  const toggle = useCallback(() => {
    if (suspendTimer.current) {
      clearTimeout(suspendTimer.current);
      suspendTimer.current = null;
    }

    if (on) {
      setOn(false);
      const ctx = ctxRef.current;
      droneRef.current?.fadeOut();
      if (ctx) {
        suspendTimer.current = setTimeout(() => {
          suspendTimer.current = null;
          if (ctx.state === 'running') void ctx.suspend().catch(() => {});
        }, FADE_SECONDS * 1000);
      }
      return;
    }

    try {
      if (!ctxRef.current) {
        const Ctor = getAudioContextCtor();
        if (!Ctor) {
          setSupported(false);
          return;
        }
        ctxRef.current = new Ctor();
        droneRef.current = createAmbientDrone(ctxRef.current);
      }
      const ctx = ctxRef.current;
      if (ctx.state === 'suspended') void ctx.resume().catch(() => {});
      droneRef.current?.fadeIn(DEFAULT_VOLUME);
      setOn(true);
    } catch {
      setSupported(false);
    }
  }, [on]);

  return (
    <button
      type="button"
      aria-pressed={on}
      aria-label={SOUND_TOGGLE_LABEL}
      title={supported ? SOUND_TOGGLE_LABEL : 'Ambient sound unavailable in this browser'}
      disabled={!supported}
      onClick={toggle}
      className="inline-flex items-center gap-2 rounded border border-brass px-3 py-1 font-display text-sm text-parchment hover:text-candle focus-visible:outline-2 focus-visible:outline-solid focus-visible:outline-offset-2 focus-visible:outline-candle disabled:cursor-not-allowed disabled:text-dust"
    >
      <span aria-hidden="true">{on ? '🔊' : '🔇'}</span>
      <span aria-hidden="true">{SOUND_TOGGLE_LABEL}</span>
      <span aria-hidden="true" data-testid="sound-toggle-state" className="text-xs uppercase">
        {!supported ? 'n/a' : on ? 'on' : 'off'}
      </span>
    </button>
  );
}

export default SoundToggle;
