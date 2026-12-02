// @vitest-environment node
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * Smoke test for the Kiro agent hooks (Requirement 9.1–9.5).
 */

interface HookEntry {
  name: string;
  trigger: string;
  matcher: string;
  action: { type: 'command'; command: string } | { type: 'agent'; prompt: string };
}

interface HookFile {
  version: string;
  hooks: HookEntry[];
}

const HOOKS_DIR = join(process.cwd(), '.kiro', 'hooks');

function loadHook(file: string): HookFile {
  const path = join(HOOKS_DIR, file);
  expect(existsSync(path), `${file} should exist`).toBe(true);
  const parsed = JSON.parse(readFileSync(path, 'utf8')) as HookFile;
  expect(parsed.version).toBe('v1');
  expect(Array.isArray(parsed.hooks)).toBe(true);
  expect(parsed.hooks.length).toBeGreaterThan(0);
  return parsed;
}

function text(entry: HookEntry): string {
  return entry.action.type === 'command' ? entry.action.command : entry.action.prompt;
}

describe('Kiro agent hooks', () => {
  it('lint-on-save runs eslint and tsc on .ts/.tsx saves (9.1)', () => {
    const [hook] = loadHook('lint-on-save.json').hooks;
    expect(hook.trigger).toBe('PostFileSave');
    const re = new RegExp(hook.matcher);
    expect(re.test('src/lib/format.ts')).toBe(true);
    expect(re.test('src/components/Vial.tsx')).toBe(true);
    expect(re.test('src/data/prices.json')).toBe(false);
    expect(hook.action.type).toBe('command');
    expect(text(hook)).toContain('eslint');
    expect(text(hook)).toContain('tsc --noEmit');
  });

  it('test-on-save runs vitest --run on src/ saves (9.2)', () => {
    const [hook] = loadHook('test-on-save.json').hooks;
    expect(hook.trigger).toBe('PostFileSave');
    const re = new RegExp(hook.matcher);
    expect(re.test('src/lib/purse.ts')).toBe(true);
    expect(re.test('/workspace/alembic-exchange/src/app/page.tsx')).toBe(true);
    expect(re.test('README.md')).toBe(false);
    expect(hook.action.type).toBe('command');
    expect(text(hook)).toContain('vitest --run');
  });

  it('prices-source-sync reminds to update prices-sources.md (9.3)', () => {
    const [hook] = loadHook('prices-source-sync.json').hooks;
    const re = new RegExp(hook.matcher);
    expect(re.test('src/data/prices.json')).toBe(true);
    expect(re.test('src/data/elements.json')).toBe(false);
    expect(hook.action.type).toBe('agent');
    expect(text(hook)).toContain('prices-sources.md');
    expect(text(hook)).toContain('elements.json');
  });

  it('accessibility-reminder fires on component create and edit (9.4)', () => {
    const { hooks } = loadHook('accessibility-reminder.json');
    expect(hooks.map((h) => h.trigger).sort()).toEqual(['PostFileCreate', 'PostFileSave']);
    for (const hook of hooks) {
      const re = new RegExp(hook.matcher);
      expect(re.test('src/components/VialGrid.tsx')).toBe(true);
      expect(re.test('src/lib/format.ts')).toBe(false);
      expect(hook.action.type).toBe('agent');
      const prompt = text(hook);
      for (const needle of ['ARIA', '4.5:1', '#060a1a', '2px focus', 'prefers-reduced-motion', 'keyboard']) {
        expect(prompt).toContain(needle);
      }
    }
  });

  it('every hook message is concise (9.5)', () => {
    const files = [
      'lint-on-save.json',
      'test-on-save.json',
      'prices-source-sync.json',
      'accessibility-reminder.json',
    ];
    for (const file of files) {
      for (const hook of loadHook(file).hooks) {
        expect(text(hook).length).toBeLessThanOrEqual(700);
      }
    }
  });
});
