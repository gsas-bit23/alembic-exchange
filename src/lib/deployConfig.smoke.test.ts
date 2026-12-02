// @vitest-environment node
// Smoke test for deployment config consistency (Req 10.3, 10.6): Next.js must
// use static export, and vercel.json must build with `next build` and serve the
// export directory (`out/`).
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import nextConfig from '../../next.config';

const root = path.resolve(__dirname, '../..');

describe('deployment config', () => {
  it('next.config uses static export', () => {
    expect(nextConfig.output).toBe('export');
  });

  it('vercel.json builds with next build and serves out/', () => {
    const vercel = JSON.parse(readFileSync(path.join(root, 'vercel.json'), 'utf8'));
    expect(vercel.buildCommand).toBe('next build');
    expect(vercel.outputDirectory).toBe('out');
  });

  it('vercel.json serves out/ as plain static files with clean URLs', () => {
    const vercel = JSON.parse(readFileSync(path.join(root, 'vercel.json'), 'utf8'));
    // "Other" preset: the Next.js preset rejects an overridden outputDirectory
    // for static exports (routes-manifest.json not found).
    expect(vercel.framework).toBeNull();
    // /portfolio and /about must resolve to portfolio.html / about.html.
    expect(vercel.cleanUrls).toBe(true);
    // No serverless compute configured (Req 10.2, 10.3).
    expect(vercel.functions).toBeUndefined();
    expect(vercel.crons).toBeUndefined();
    expect(vercel.builds).toBeUndefined();
  });

  it('build script is next build', () => {
    const pkg = JSON.parse(readFileSync(path.join(root, 'package.json'), 'utf8'));
    expect(pkg.scripts.build).toBe('next build');
  });
});
