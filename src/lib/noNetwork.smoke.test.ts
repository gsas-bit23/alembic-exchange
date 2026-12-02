// @vitest-environment node
// Smoke test for deployment readiness (Req 10.2, 10.5): the app ships as a
// static export with no server code and makes no runtime network requests;
// price data comes from the bundled prices.json.
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';

const root = path.resolve(__dirname, '../..');
const srcDir = path.join(root, 'src');

function listSourceFiles(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const full = path.join(dir, name);
    if (statSync(full).isDirectory()) return listSourceFiles(full);
    return /\.(ts|tsx)$/.test(name) && !/\.test\.(ts|tsx)$/.test(name) ? [full] : [];
  });
}

const sourceFiles = listSourceFiles(srcDir);
const rel = (f: string) => path.relative(root, f);

describe('no runtime network or server code', () => {
  it('finds source files to scan', () => {
    expect(sourceFiles.length).toBeGreaterThan(0);
  });

  it('source makes no network requests', () => {
    const pattern = /\bfetch\s*\(|XMLHttpRequest|\bWebSocket\b|\bEventSource\b|sendBeacon|from\s+['"]axios['"]/;
    const offenders = sourceFiles.filter((f) => pattern.test(readFileSync(f, 'utf8'))).map(rel);
    expect(offenders).toEqual([]);
  });

  it('has no API routes, middleware, or server actions', () => {
    const serverFiles = sourceFiles
      .filter((f) => /^(route|middleware)\.(ts|tsx)$/.test(path.basename(f)))
      .map(rel);
    expect(serverFiles).toEqual([]);
    const serverActions = sourceFiles
      .filter((f) => /['"]use server['"]/.test(readFileSync(f, 'utf8')))
      .map(rel);
    expect(serverActions).toEqual([]);
    for (const p of ['middleware.ts', 'src/middleware.ts', 'api', 'src/app/api', 'src/pages/api']) {
      expect(existsSync(path.join(root, p)), p).toBe(false);
    }
  });

  it('requires no environment variables', () => {
    const offenders = sourceFiles
      .filter((f) => /process\.env\b/.test(readFileSync(f, 'utf8')))
      .map(rel);
    expect(offenders).toEqual([]);
  });
});
