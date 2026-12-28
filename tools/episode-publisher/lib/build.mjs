import { spawn } from 'node:child_process';

/**
 * Run the site build (`npm run build`, which generates search-index.json and runs astro build).
 * @param {{
 *   repoRoot: string,
 *   dryRun?: boolean,
 *   onLog?: (chunk: string) => void,
 * }} options
 * @returns {Promise<{ ok: boolean, skipped?: boolean, durationMs: number, outputTail: string }>}
 */
export function runSiteBuild({ repoRoot, dryRun = false, onLog }) {
  if (dryRun) {
    return Promise.resolve({ ok: true, skipped: true, durationMs: 0, outputTail: '' });
  }

  const startedAt = Date.now();
  return new Promise((resolve, reject) => {
    const child = spawn('npm', ['run', 'build'], {
      cwd: repoRoot,
      env: process.env,
    });
    let combined = '';
    const maxLog = 20000;
    const append = (chunk) => {
      const text = chunk.toString('utf8');
      combined += text;
      if (combined.length > maxLog) combined = combined.slice(-maxLog);
      onLog?.(text);
    };
    child.stdout.on('data', append);
    child.stderr.on('data', append);
    child.on('error', reject);
    child.on('close', (code) => {
      const durationMs = Date.now() - startedAt;
      if (code === 0) {
        resolve({ ok: true, durationMs, outputTail: combined.slice(-4000) });
      } else {
        const err = new Error(`Site build failed (exit ${code}):\n${combined.slice(-2000)}`);
        /** @type {any} */ (err).outputTail = combined.slice(-4000);
        reject(err);
      }
    });
  });
}
