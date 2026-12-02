'use client';
// Header sound toggle (Req 6.5, 6.8): off by default every session, exposes
// state via aria-pressed, and plays a procedural Web Audio drone capped at
// MAX_VOLUME. The AudioContext is created lazily on the first click so we
// respect browser autoplay policies and never touch Web Audio during render.
import { useCallback, useEffect, useRef, useState } from 'react';
import { Volume2, VolumeX } from 'lucide-react';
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

  const stateText = !supported ? 'n/a' : on ? 'on' : 'off';
  return (
    <button
      type="button"
      aria-pressed={on}
      // The name contains the visible text ("Sound" + state), WCAG 2.5.3
      // label-in-name, so voice-control users can say what they see.
      aria-label={`${SOUND_TOGGLE_LABEL} ${stateText}`}
      title={supported ? SOUND_TOGGLE_LABEL : 'Ambient sound unavailable in this browser'}
      disabled={!supported}
      onClick={toggle}
      className={[
        'inline-flex h-9 items-center gap-1.5 rounded-full border px-3 text-xs font-medium transition-colors duration-200 motion-reduce:transition-none',
        'focus-visible:outline-2 focus-visible:outline-solid focus-visible:outline-offset-2 focus-visible:outline-accent',
        'disabled:cursor-not-allowed disabled:text-faint',
        on
          ? 'border-accent/60 bg-accent/10 text-accent'
          : 'border-line bg-surface/70 text-muted hover:border-line-strong hover:text-fg',
      ].join(' ')}
    >
      <span aria-hidden="true">{on ? <Volume2 size={15} /> : <VolumeX size={15} />}</span>
      <span aria-hidden="true" className="hidden md:inline">
        Sound
      </span>
      <span aria-hidden="true" data-testid="sound-toggle-state" className="font-mono uppercase">
        {stateText}
      </span>
    </button>
  );
}

export default SoundToggle;
