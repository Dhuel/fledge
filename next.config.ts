import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  // Next.js would otherwise write an AGENTS.md file into the repository each time the app is run.
  // Its wording does not pass this repository's wording check, so both blocks it writes are turned off.
  agentRules: false,
  experimental: { agentUpgrade: false },
};

export default nextConfig;
