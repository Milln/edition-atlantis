import { execSync } from 'node:child_process';

let cachedGitHash: string | null = null;
let cachedBuildVersion: string | null = null;

export function getGitHash(): string {
  if (cachedGitHash !== null) return cachedGitHash;
  let hash: string;
  try {
    hash = execSync('git rev-parse --short HEAD').toString().trim();
  } catch {
    hash = 'no-git-info';
  }
  cachedGitHash = hash;
  return hash;
}

export function getBuildVersion(): string {
  if (cachedBuildVersion !== null) return cachedBuildVersion;

  const env =
    (globalThis as { process?: { env?: Record<string, string | undefined> } }).process?.env ?? {};

  const envVersion = env.BUILD_VERSION?.trim();
  if (envVersion) {
    cachedBuildVersion = envVersion;
    return envVersion;
  }

  const buildDate = new Date().toISOString().slice(0, 10).replace(/-/g, '.');
  const shortSha = env.GITHUB_SHA?.slice(0, 7) || getGitHash();
  const runNumber = env.GITHUB_RUN_NUMBER?.trim();

  const version = runNumber
    ? `${buildDate}-r${runNumber}-${shortSha}`
    : `${buildDate}-local-${shortSha}`;

  cachedBuildVersion = version;
  return version;
}
