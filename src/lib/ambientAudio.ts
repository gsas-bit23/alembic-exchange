// Procedural ambient "haunted laboratory" drone built with the Web Audio API
// (Req 6.5). No audio files: two detuned oscillators plus low-pass filtered
// noise feed a master GainNode whose gain is always clamped to MAX_VOLUME.

/** Hard cap on master output gain (Req 6.5: volume capped at 50%). */
export const MAX_VOLUME = 0.5;
/** Default playing volume (below the cap). */
export const DEFAULT_VOLUME = 0.35;
/** Fade-in / fade-out duration in seconds. */
export const FADE_SECONDS = 0.8;

const BASE_FREQUENCY_HZ = 55; // low A drone
const DETUNE_CENTS = 7;
const NOISE_CUTOFF_HZ = 420;
const NOISE_LEVEL = 0.25;
const OSC_LEVEL = 0.5;

/** Clamp any requested volume into [0, MAX_VOLUME]; non-finite → 0. */
export function clampVolume(volume: number): number {
  if (!Number.isFinite(volume) || volume <= 0) return 0;
  return Math.min(volume, MAX_VOLUME);
}

type AudioContextCtor = new () => AudioContext;

/** Returns the AudioContext constructor if the environment provides one. */
export function getAudioContextCtor(): AudioContextCtor | null {
  if (typeof window === 'undefined') return null;
  const w = window as unknown as {
    AudioContext?: AudioContextCtor;
    webkitAudioContext?: AudioContextCtor;
  };
  return w.AudioContext ?? w.webkitAudioContext ?? null;
}

export interface AmbientDrone {
  readonly master: GainNode;
  /** Ramp master gain to `volume` (clamped to MAX_VOLUME). */
  fadeIn(volume?: number): void;
  /** Ramp master gain to 0. */
  fadeOut(): void;
  /** Stop all sources and disconnect the graph. */
  dispose(): void;
}

function createNoiseBuffer(ctx: AudioContext): AudioBuffer {
  const length = Math.max(1, Math.floor(ctx.sampleRate * 2));
  const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < length; i++) data[i] = Math.random() * 2 - 1;
  return buffer;
}

/**
 * Build and start the drone graph on `ctx`. The master gain starts at 0, so
 * nothing is audible until `fadeIn` is called.
 */
export function createAmbientDrone(ctx: AudioContext): AmbientDrone {
  const master = ctx.createGain();
  master.gain.value = 0;
  master.connect(ctx.destination);

  const oscillators = [-DETUNE_CENTS, DETUNE_CENTS].map((detune) => {
    const osc = ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.value = BASE_FREQUENCY_HZ;
    osc.detune.value = detune;
    const level = ctx.createGain();
    level.gain.value = OSC_LEVEL;
    osc.connect(level);
    level.connect(master);
    return { osc, level };
  });

  const noise = ctx.createBufferSource();
  noise.buffer = createNoiseBuffer(ctx);
  noise.loop = true;
  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = NOISE_CUTOFF_HZ;
  const noiseLevel = ctx.createGain();
  noiseLevel.gain.value = NOISE_LEVEL;
  noise.connect(filter);
  filter.connect(noiseLevel);
  noiseLevel.connect(master);

  oscillators.forEach(({ osc }) => osc.start());
  noise.start();

  const rampTo = (target: number) => {
    const now = ctx.currentTime;
    const param = master.gain;
    param.cancelScheduledValues(now);
    param.setValueAtTime(clampVolume(param.value), now);
    param.linearRampToValueAtTime(clampVolume(target), now + FADE_SECONDS);
  };

  return {
    master,
    fadeIn(volume = DEFAULT_VOLUME) {
      rampTo(volume);
    },
    fadeOut() {
      rampTo(0);
    },
    dispose() {
      for (const { osc, level } of oscillators) {
        try {
          osc.stop();
        } catch {
          /* already stopped */
        }
        osc.disconnect();
        level.disconnect();
      }
      try {
        noise.stop();
      } catch {
        /* already stopped */
      }
      noise.disconnect();
      filter.disconnect();
      noiseLevel.disconnect();
      master.disconnect();
    },
  };
}
