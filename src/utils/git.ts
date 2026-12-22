import { execSync } from 'node:child_process';

let cachedGitHash: string | null = null;

export function getGitHash(): string {
  if (cachedGitHash !== null) return cachedGitHash;
  try {
    cachedGitHash = execSync('git rev-parse --short HEAD').toString().trim();
  } catch {
    cachedGitHash = 'no-git-info';
  }
  return cachedGitHash;
}
