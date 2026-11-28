import path from 'node:path';
import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  output: 'export',
  // Pin the tracing root to this repo — a stray lockfile exists in the
  // parent workspace directory which confuses root inference.
  outputFileTracingRoot: path.join(__dirname),
};

export default nextConfig;

