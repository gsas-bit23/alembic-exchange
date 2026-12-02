import { act, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import fc from 'fast-check';
import { SoundToggle } from './SoundToggle';
import { Header } from './Header';
import { AccountProvider } from './providers/AccountProvider';
import { clampVolume, createAmbientDrone, MAX_VOLUME } from '@/lib/ambientAudio';

/** Minimal AudioParam mock that records every value scheduled on it. */
class MockParam {
  value = 0;
  scheduled: number[] = [];
  setValueAtTime(v: number) {
    this.value = v;
    this.scheduled.push(v);
  }
  linearRampToValueAtTime(v: number) {
    this.value = v;
    this.scheduled.push(v);
  }
  cancelScheduledValues() {}
}

class MockNode {
  connect = vi.fn();
  disconnect = vi.fn();
}

class MockGain extends MockNode {
  gain = new MockParam();
}

class MockOsc extends MockNode {
  type = 'sine';
  frequency = new MockParam();
  detune = new MockParam();
  start = vi.fn();
  stop = vi.fn();
}

class MockSource extends MockNode {
  buffer: unknown = null;
  loop = false;
  start = vi.fn();
  stop = vi.fn();
}

class MockFilter extends MockNode {
  type = 'lowpass';
  frequency = new MockParam();
}

const instances: MockAudioContext[] = [];

class MockAudioContext {
  state: AudioContextState = 'running';
  currentTime = 0;
  sampleRate = 8000;
  destination = new MockNode();
  gains: MockGain[] = [];
  oscillators: MockOsc[] = [];
  resume = vi.fn(async () => {
    this.state = 'running';
  });
  suspend = vi.fn(async () => {
    this.state = 'suspended';
  });
  close = vi.fn(async () => {
    this.state = 'closed';
  });
  constructor() {
    instances.push(this);
  }
  createGain() {
    const g = new MockGain();
    this.gains.push(g);
    return g;
  }
  createOscillator() {
    const o = new MockOsc();
    this.oscillators.push(o);
    return o;
  }
  createBufferSource() {
    return new MockSource();
  }
  createBiquadFilter() {
    return new MockFilter();
  }
  createBuffer(_channels: number, length: number) {
    const data = new Float32Array(length);
    return { getChannelData: () => data };
  }
}

const asCtx = (m: MockAudioContext) => m as unknown as AudioContext;

beforeEach(() => {
  instances.length = 0;
  vi.stubGlobal('AudioContext', MockAudioContext);
  localStorage.clear();
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

describe('ambientAudio', () => {
  it('clampVolume never exceeds MAX_VOLUME (0.5) and never goes negative', () => {
    expect(MAX_VOLUME).toBe(0.5);
    fc.assert(
      fc.property(fc.double(), (v) => {
        const c = clampVolume(v);
        return c >= 0 && c <= MAX_VOLUME;
      }),
    );
    expect(clampVolume(0.3)).toBe(0.3);
    expect(clampVolume(2)).toBe(0.5);
    expect(clampVolume(Number.NaN)).toBe(0);
  });

  it('builds two detuned oscillators plus noise into a master gain capped at 0.5', () => {
    const ctx = new MockAudioContext();
    const drone = createAmbientDrone(asCtx(ctx));
    expect(ctx.oscillators).toHaveLength(2);
    const detunes = ctx.oscillators.map((o) => o.detune.value);
    expect(detunes[0]).not.toBe(detunes[1]);
    const master = drone.master as unknown as MockGain;
    expect(master.gain.value).toBe(0);
    drone.fadeIn(5);
    expect(Math.max(...master.gain.scheduled)).toBeLessThanOrEqual(MAX_VOLUME);
    expect(master.gain.value).toBe(MAX_VOLUME);
    drone.fadeOut();
    expect(master.gain.value).toBe(0);
  });
});

describe('SoundToggle', () => {
  it('is off by default and creates no AudioContext before a click', () => {
    render(<SoundToggle />);
    const btn = screen.getByRole('button', { name: /^Ambient sound (on|off|n\/a)$/ });
    expect(btn.getAttribute('aria-pressed')).toBe('false');
    expect(instances).toHaveLength(0);
  });

  it('toggles aria-pressed, keeps gain ≤ 0.5, and suspends when turned off', () => {
    vi.useFakeTimers();
    render(<SoundToggle />);
    const btn = screen.getByRole('button', { name: /^Ambient sound (on|off|n\/a)$/ });

    fireEvent.click(btn);
    expect(btn.getAttribute('aria-pressed')).toBe('true');
    expect(instances).toHaveLength(1);
    const ctx = instances[0];
    for (const g of ctx.gains) {
      expect(Math.max(0, ...g.gain.scheduled, g.gain.value)).toBeLessThanOrEqual(MAX_VOLUME);
    }

    fireEvent.click(btn);
    expect(btn.getAttribute('aria-pressed')).toBe('false');
    act(() => {
      vi.runAllTimers();
    });
    expect(ctx.suspend).toHaveBeenCalled();

    // Re-enabling reuses the same context.
    fireEvent.click(btn);
    expect(btn.getAttribute('aria-pressed')).toBe('true');
    expect(instances).toHaveLength(1);
  });

  it('closes the AudioContext on unmount', () => {
    const { unmount } = render(<SoundToggle />);
    fireEvent.click(screen.getByRole('button', { name: /^Ambient sound (on|off|n\/a)$/ }));
    unmount();
    expect(instances[0].close).toHaveBeenCalled();
  });

  it('is disabled when Web Audio is unavailable', () => {
    vi.stubGlobal('AudioContext', undefined);
    render(<SoundToggle />);
    const btn = screen.getByRole('button', { name: /^Ambient sound (on|off|n\/a)$/ }) as HTMLButtonElement;
    expect(btn.disabled).toBe(true);
    expect(btn.getAttribute('aria-pressed')).toBe('false');
  });

  it('renders inside the Header sound toggle slot', () => {
    render(
      <AccountProvider>
        <Header soundToggle={<SoundToggle />} />
      </AccountProvider>,
    );
    const slot = screen.getByTestId('sound-toggle-slot');
    const btn = screen.getByRole('button', { name: /^Ambient sound (on|off|n\/a)$/ });
    expect(slot.contains(btn)).toBe(true);
  });
});

describe('SoundToggle accessible name (label-in-name)', () => {
  it('contains the visible text and follows the state', () => {
    render(<SoundToggle />);
    const btn = screen.getByRole('button', { name: /^Ambient sound/ });
    const visible = [...btn.querySelectorAll('span')].map((s) => s.textContent).filter(Boolean).join(' ').toLowerCase();
    expect(visible).toBe('sound off');
    expect(btn.getAttribute('aria-label')!.toLowerCase()).toContain(visible);
    fireEvent.click(btn);
    expect(btn.getAttribute('aria-label')).toBe('Ambient sound on');
    expect(btn.getAttribute('aria-pressed')).toBe('true');
  });
});
