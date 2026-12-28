import { S3Client, PutObjectCommand, HeadObjectCommand } from '@aws-sdk/client-s3';
import { readFile, stat } from 'node:fs/promises';
import { spawn } from 'node:child_process';

const DEFAULT_BUCKET = 'kedma-audio';
const DEFAULT_PUBLIC_BASE_URL = 'https://audio.kedma.xyz';
const CF_PUT_MAX_BYTES = 300 * 1024 * 1024; // 300 MB limit documented by `cf r2 objects put`

/**
 * Check if explicit S3 API credentials are present in env.
 * @param {NodeJS.ProcessEnv} env
 */
export function hasS3Env(env) {
  return Boolean(env.R2_ACCOUNT_ID && env.R2_ACCESS_KEY_ID && env.R2_SECRET_ACCESS_KEY);
}

/**
 * Resolve R2 bucket and public base URL from env or Kedma defaults.
 * @param {NodeJS.ProcessEnv} env
 */
export function r2Config(env) {
  return {
    bucket: env.R2_BUCKET || DEFAULT_BUCKET,
    publicBaseUrl: (env.R2_PUBLIC_BASE_URL || DEFAULT_PUBLIC_BASE_URL).replace(/\/$/, ''),
  };
}

/**
 * @param {NodeJS.ProcessEnv} env
 */
export function createR2Client(env) {
  const accountId = env.R2_ACCOUNT_ID;
  const accessKeyId = env.R2_ACCESS_KEY_ID;
  const secretAccessKey = env.R2_SECRET_ACCESS_KEY;
  if (!accountId || !accessKeyId || !secretAccessKey) {
    throw new Error('Missing R2_ACCOUNT_ID, R2_ACCESS_KEY_ID, or R2_SECRET_ACCESS_KEY');
  }
  return new S3Client({
    region: 'auto',
    endpoint: `https://${accountId}.r2.cloudflarestorage.com`,
    credentials: { accessKeyId, secretAccessKey },
  });
}

/**
 * Run a `cf` CLI command and capture stdout/stderr.
 * @param {string[]} args
 * @param {{ timeoutMs?: number }} [options]
 * @returns {Promise<{ stdout: string, stderr: string }>}
 */
export function runCf(args, options = {}) {
  const timeoutMs = options.timeoutMs ?? 0;
  return new Promise((resolve, reject) => {
    const child = spawn('cf', args, { env: process.env });
    let stdout = '';
    let stderr = '';
    /** @type {NodeJS.Timeout | null} */
    let timer = null;
    if (timeoutMs > 0) {
      timer = setTimeout(() => {
        child.kill('SIGTERM');
        reject(new Error(`cf ${args.join(' ')} timed out after ${timeoutMs}ms`));
      }, timeoutMs);
    }
    child.stdout.on('data', (chunk) => {
      stdout += chunk;
    });
    child.stderr.on('data', (chunk) => {
      stderr += chunk;
    });
    child.on('error', (err) => {
      if (timer) clearTimeout(timer);
      reject(err);
    });
    child.on('close', (code) => {
      if (timer) clearTimeout(timer);
      if (code === 0) resolve({ stdout, stderr });
      else reject(new Error(`cf ${args.join(' ')} failed (${code}): ${(stderr || stdout).trim()}`));
    });
  });
}

/**
 * Parse JSON from `cf` stdout, stripping any banner text before the first `{` or `[`.
 * @param {string} raw
 */
export function parseCfJson(raw) {
  const text = String(raw || '').trim();
  const objIdx = text.indexOf('{');
  const arrIdx = text.indexOf('[');
  let start = -1;
  if (objIdx !== -1 && arrIdx !== -1) start = Math.min(objIdx, arrIdx);
  else start = Math.max(objIdx, arrIdx);
  if (start === -1) {
    throw new Error(`Could not find JSON in cf output: ${text.slice(0, 200)}`);
  }
  return JSON.parse(text.slice(start));
}

/**
 * Check whether R2 is reachable via `.env` S3 keys or `cf` CLI OAuth session.
 * @param {NodeJS.ProcessEnv} env
 */
export async function checkR2Status(env) {
  const { bucket, publicBaseUrl } = r2Config(env);
  if (hasS3Env(env)) {
    return {
      configured: true,
      mode: 's3',
      bucket,
      publicBaseUrl,
      detail: 'S3 API (.env)',
    };
  }
  try {
    const { stdout } = await runCf(['auth', 'whoami', '--json', '-q'], { timeoutMs: 8000 });
    const info = parseCfJson(stdout);
    if (info?.authenticated) {
      const email = info.email || info.accounts?.[0]?.name || 'Cloudflare';
      return {
        configured: true,
        mode: 'cf',
        bucket,
        publicBaseUrl,
        detail: `cf CLI (${email})`,
      };
    }
    return {
      configured: false,
      mode: 'none',
      bucket,
      publicBaseUrl,
      error: 'cf CLI לא מחובר. הרץ: cf auth login',
    };
  } catch (err) {
    return {
      configured: false,
      mode: 'none',
      bucket,
      publicBaseUrl,
      error: err instanceof Error ? err.message : String(err),
    };
  }
}

/**
 * Check if an object already exists in R2.
 * @param {{ env: NodeJS.ProcessEnv, key: string }} options
 */
export async function checkR2ObjectExists({ env, key }) {
  const { bucket } = r2Config(env);
  const cleanKey = String(key || '').trim().replace(/^\/+/, '');
  if (!cleanKey) return { exists: false };

  if (hasS3Env(env)) {
    const client = createR2Client(env);
    try {
      const head = await client.send(new HeadObjectCommand({ Bucket: bucket, Key: cleanKey }));
      return {
        exists: true,
        size: head.ContentLength ?? null,
        lastModified: head.LastModified ? head.LastModified.toISOString() : null,
      };
    } catch (err) {
      if (err?.$metadata?.httpStatusCode === 404 || err?.name === 'NotFound') {
        return { exists: false };
      }
      throw err;
    }
  }

  const { stdout } = await runCf(
    ['r2', 'objects', 'list', '--bucket-name', bucket, '--prefix', cleanKey, '-q'],
    { timeoutMs: 15000 },
  );
  const list = parseCfJson(stdout);
  if (Array.isArray(list)) {
    const match = list.find((item) => item?.key === cleanKey);
    if (match) {
      return {
        exists: true,
        size: match.size ?? null,
        lastModified: match.last_modified ?? null,
      };
    }
  }
  return { exists: false };
}

/**
 * Upload an audio file to Cloudflare R2 using `.env` S3 keys (if present) or `cf` CLI.
 * @param {{
 *   env: NodeJS.ProcessEnv,
 *   key: string,
 *   filePath: string,
 *   contentType?: string,
 *   dryRun?: boolean,
 *   onProgress?: (info: { phase: string, message: string }) => void,
 * }} options
 */
export async function uploadAudio(options) {
  const { env, key, filePath, contentType = 'audio/mpeg', dryRun = false, onProgress } = options;
  const cleanKey = String(key || '').trim().replace(/^\/+/, '');
  if (dryRun) {
    return { key: cleanKey, dryRun: true, mode: 'dry-run' };
  }
  const { bucket } = r2Config(env);

  if (hasS3Env(env)) {
    onProgress?.({ phase: 'uploading', message: `מעלה ל-R2 דרך S3 API: ${cleanKey}` });
    const client = createR2Client(env);
    const body = await readFile(filePath);
    await client.send(
      new PutObjectCommand({
        Bucket: bucket,
        Key: cleanKey,
        Body: body,
        ContentType: contentType,
      }),
    );
    return { key: cleanKey, dryRun: false, mode: 's3' };
  }

  const info = await stat(filePath);
  if (info.size > CF_PUT_MAX_BYTES) {
    throw new Error(
      `קובץ האודיו גדול מ-300MB (${(info.size / (1024 * 1024)).toFixed(1)}MB). ` +
        'הפקודה cf r2 objects put מוגבלת ל-300MB — הוסף מפתחות R2 S3 ל-.env להעלאת קבצים גדולים.',
    );
  }

  onProgress?.({ phase: 'uploading', message: `מעלה ל-R2 דרך cf CLI: ${cleanKey}` });
  await runCf([
    'r2',
    'objects',
    'put',
    cleanKey,
    '--bucket-name',
    bucket,
    '--file',
    filePath,
    '--content-type',
    contentType,
    '-q',
  ]);
  return { key: cleanKey, dryRun: false, mode: 'cf' };
}
