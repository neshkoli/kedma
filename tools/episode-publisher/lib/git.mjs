import { spawn } from 'node:child_process';

/**
 * @param {string} repoRoot
 * @param {string[]} args
 * @returns {Promise<{ stdout: string, stderr: string }>}
 */
export function runGit(repoRoot, args) {
  return new Promise((resolve, reject) => {
    const child = spawn('git', args, { cwd: repoRoot, env: process.env });
    let stdout = '';
    let stderr = '';
    child.stdout.on('data', (chunk) => {
      stdout += chunk;
    });
    child.stderr.on('data', (chunk) => {
      stderr += chunk;
    });
    child.on('error', reject);
    child.on('close', (code) => {
      if (code === 0) resolve({ stdout, stderr });
      else reject(new Error(`git ${args.join(' ')} failed (${code}): ${stderr || stdout}`));
    });
  });
}

function remoteToWebUrl(remoteUrl) {
  const s = String(remoteUrl || '').trim();
  const httpsMatch = s.match(/^https:\/\/github\.com\/([^/]+)\/([^/.]+)(?:\.git)?\/?$/i);
  if (httpsMatch) return `https://github.com/${httpsMatch[1]}/${httpsMatch[2]}`;
  const sshMatch = s.match(/^git@github\.com:([^/]+)\/([^/.]+)(?:\.git)?$/i);
  if (sshMatch) return `https://github.com/${sshMatch[1]}/${sshMatch[2]}`;
  return '';
}

/**
 * Inspect current git branch, dirty working tree files, and origin web URL.
 * @param {string} repoRoot
 */
export async function getGitStatus(repoRoot) {
  const [{ stdout: branchOut }, { stdout: statusOut }, remoteOut] = await Promise.all([
    runGit(repoRoot, ['branch', '--show-current']),
    runGit(repoRoot, ['status', '--porcelain']),
    runGit(repoRoot, ['remote', 'get-url', 'origin']).catch(() => ({ stdout: '' })),
  ]);
  const dirtyFiles = statusOut
    .split('\n')
    .map((line) => line.trimEnd())
    .filter(Boolean);
  const remoteUrl = remoteOut.stdout.trim();
  return {
    branch: branchOut.trim() || 'HEAD',
    dirtyFiles,
    dirtyCount: dirtyFiles.length,
    remoteUrl,
    repoWebUrl: remoteToWebUrl(remoteUrl),
  };
}

/**
 * Commit episode paths on the current branch, then push that commit to origin/main.
 * Uses `HEAD:main` so a feature-branch worktree still updates production main.
 *
 * @param {{
 *   repoRoot: string,
 *   paths: string[],
 *   optionalPaths?: string[],
 *   message: string,
 *   dryRun?: boolean,
 *   remote?: string,
 *   branch?: string,
 * }} options
 */
export async function gitPublish(options) {
  const {
    repoRoot,
    paths,
    optionalPaths = [],
    message,
    dryRun = false,
    remote = 'origin',
    branch = 'main',
  } = options;

  if (!paths.length) throw new Error('no paths to commit');

  if (dryRun) {
    return { committed: false, pushed: false, dryRun: true, stagedPaths: paths };
  }

  const { stdout: currentBranchOut } = await runGit(repoRoot, ['branch', '--show-current']);
  const currentBranch = currentBranchOut.trim();

  const toStage = [...paths];
  for (const opt of optionalPaths) {
    const { stdout: st } = await runGit(repoRoot, ['status', '--porcelain', '--', opt]).catch(() => ({ stdout: '' }));
    if (st.trim()) {
      toStage.push(opt);
    }
  }

  await runGit(repoRoot, ['add', '--', ...toStage]);
  await runGit(repoRoot, ['commit', '-m', message]);

  const { stdout: hashOut } = await runGit(repoRoot, ['rev-parse', '--short', 'HEAD']);
  const commitHash = hashOut.trim();

  // Push current HEAD to the deploy branch (main), not "local main" which may lag.
  await runGit(repoRoot, ['push', remote, `HEAD:${branch}`]);
  return {
    committed: true,
    pushed: true,
    dryRun: false,
    fromBranch: currentBranch,
    toBranch: branch,
    commitHash,
    stagedPaths: toStage,
  };
}
