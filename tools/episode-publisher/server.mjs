import http from 'node:http';
import { randomUUID } from 'node:crypto';
import { readFile, unlink, access, writeFile } from 'node:fs/promises';
import { constants as fsConstants, createReadStream, createWriteStream } from 'node:fs';
import { pipeline } from 'node:stream/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { tmpdir } from 'node:os';
import Busboy from 'busboy';
import dotenv from 'dotenv';

import {
  buildEpisodePaths,
  episodeImageSrc,
  sanitizeAudioKeyName,
  suggestDefaults,
} from './lib/episode-paths.mjs';
import { scanSiteMetadata } from './lib/site-metadata.mjs';
import { listExistingEpisodes, loadExistingEpisode } from './lib/episodes-repo.mjs';
import { probeDuration } from './lib/duration.mjs';
import { renderEpisodeMarkdown } from './lib/markdown-preview.mjs';
import { serializeEpisodeMarkdownDraft } from './lib/frontmatter.mjs';
import { fetchSpotifyEpisode } from './lib/spotify.mjs';
import { checkR2Status, checkR2ObjectExists, uploadAudio, r2Config } from './lib/r2.mjs';
import { getGitStatus } from './lib/git.mjs';
import {
  loadDraft,
  saveDraft,
  saveStagedCover,
  saveStagedAudio,
  markAudioUploaded,
  saveStagedBodyImage,
  deleteStagedBodyImage,
  clearDraft,
  resolveStagedFile,
} from './lib/drafts.mjs';
import { publishEpisode } from './lib/publish.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const TOOL_ROOT = __dirname;
const REPO_ROOT = path.resolve(TOOL_ROOT, '../..');
const PUBLIC_DIR = path.join(TOOL_ROOT, 'public');
const SITE_PUBLIC_DIR = path.join(REPO_ROOT, 'public');
const EPISODES_ROOT = path.join(REPO_ROOT, 'src/content/episodes');
const HOST = '127.0.0.1';
const PORT = Number(process.env.PUBLISH_PORT || 8787);
const SITE_BASE_URL = 'https://www.kedma.xyz';

dotenv.config({ path: path.join(REPO_ROOT, '.env') });

function sendJson(res, status, body) {
  const data = JSON.stringify(body);
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Content-Length': Buffer.byteLength(data),
    'Cache-Control': 'no-store',
  });
  res.end(data);
}

async function readJsonBody(req, maxBytes = 10 * 1024 * 1024) {
  const chunks = [];
  let total = 0;
  for await (const chunk of req) {
    total += chunk.length;
    if (total > maxBytes) throw new Error('Request body too large');
    chunks.push(chunk);
  }
  const raw = Buffer.concat(chunks).toString('utf8');
  return raw ? JSON.parse(raw) : {};
}

function contentTypeFor(filePath) {
  const ext = path.extname(filePath).toLowerCase();
  return (
    {
      '.html': 'text/html; charset=utf-8',
      '.js': 'text/javascript; charset=utf-8',
      '.mjs': 'text/javascript; charset=utf-8',
      '.css': 'text/css; charset=utf-8',
      '.json': 'application/json; charset=utf-8',
      '.ico': 'image/x-icon',
      '.svg': 'image/svg+xml',
      '.png': 'image/png',
      '.jpg': 'image/jpeg',
      '.jpeg': 'image/jpeg',
      '.webp': 'image/webp',
      '.gif': 'image/gif',
      '.mp3': 'audio/mpeg',
      '.m4a': 'audio/mp4',
      '.wav': 'audio/wav',
      '.ogg': 'audio/ogg',
      '.ttf': 'font/ttf',
    }[ext] || 'application/octet-stream'
  );
}

async function pathExists(filePath) {
  try {
    await access(filePath, fsConstants.F_OK);
    return true;
  } catch {
    return false;
  }
}

/**
 * Serve a file with HTTP byte-range support (needed for <audio> seeking).
 */
function serveFileWithRange(req, res, filePath, size, contentType) {
  const rangeHeader = req.headers.range;
  if (!rangeHeader) {
    res.writeHead(200, {
      'Content-Type': contentType,
      'Content-Length': size,
      'Accept-Ranges': 'bytes',
      'Cache-Control': 'no-store',
    });
    createReadStream(filePath).pipe(res);
    return;
  }

  const match = rangeHeader.match(/bytes=(\d*)-(\d*)/);
  if (!match) {
    res.writeHead(416, { 'Content-Range': `bytes */${size}` });
    res.end();
    return;
  }

  let start = match[1] ? Number.parseInt(match[1], 10) : 0;
  let end = match[2] ? Number.parseInt(match[2], 10) : size - 1;
  if (Number.isNaN(start)) start = 0;
  if (Number.isNaN(end) || end >= size) end = size - 1;
  if (start > end || start >= size) {
    res.writeHead(416, { 'Content-Range': `bytes */${size}` });
    res.end();
    return;
  }

  res.writeHead(206, {
    'Content-Type': contentType,
    'Content-Length': end - start + 1,
    'Content-Range': `bytes ${start}-${end}/${size}`,
    'Accept-Ranges': 'bytes',
    'Cache-Control': 'no-store',
  });
  createReadStream(filePath, { start, end }).pipe(res);
}

/**
 * Resolve episode image for live preview:
 * 1) active draft staged body image (survives year/month/number changes!)
 * 2) repo public/ (already committed images)
 */
async function resolveEpisodeImage(urlPath) {
  const match = urlPath.match(/^\/images\/episodes\/(\d{4})\/(\d{2})\/([^/]+)\/(.+)$/);
  if (!match) return null;
  const [, year, month, number, rawFileName] = match;
  const safeName = path.basename(decodeURIComponent(rawFileName));
  const staged = await resolveStagedFile('images', safeName);
  if (staged) return staged.path;
  const stagedCover = await resolveStagedFile('cover', safeName);
  if (stagedCover) return stagedCover.path;
  const inRepo = path.join(SITE_PUBLIC_DIR, 'images', 'episodes', year, month, number, safeName);
  if (await pathExists(inRepo)) return inRepo;
  return null;
}

/**
 * Parse multipart upload streaming files to temp paths on disk.
 * @returns {Promise<{ fields: Record<string, string>, files: Array<{ fieldName: string, filename: string, mimeType: string, tempPath: string, size: number }> }>}
 */
function parseMultipartToDisk(req, maxFileSize = 600 * 1024 * 1024) {
  return new Promise((resolve, reject) => {
    const fields = {};
    /** @type {Array<{ fieldName: string, filename: string, mimeType: string, tempPath: string, size: number }>} */
    const files = [];
    const pending = [];

    const busboy = Busboy({ headers: req.headers, limits: { fileSize: maxFileSize } });
    busboy.on('field', (name, value) => {
      fields[name] = value;
    });
    busboy.on('file', (fieldName, stream, info) => {
      const { filename, mimeType } = info;
      const ext = path.extname(filename || '') || '';
      const tempPath = path.join(tmpdir(), `kedma-upload-${randomUUID()}${ext}`);
      let size = 0;
      stream.on('data', (chunk) => {
        size += chunk.length;
      });
      const ws = createWriteStream(tempPath);
      const task = pipeline(stream, ws).then(() => {
        files.push({ fieldName, filename: filename || 'file', mimeType: mimeType || 'application/octet-stream', tempPath, size });
      });
      stream.on('limit', () => {
        ws.destroy(new Error(`הקובץ גדול מדי: ${filename}`));
      });
      pending.push(task);
    });
    busboy.on('error', reject);
    busboy.on('finish', async () => {
      try {
        await Promise.all(pending);
        resolve({ fields, files });
      } catch (err) {
        for (const f of files) await unlink(f.tempPath).catch(() => {});
        reject(err);
      }
    });
    req.pipe(busboy);
  });
}

function parseTagsInput(raw) {
  if (Array.isArray(raw)) {
    return raw.map((t) => String(t).trim()).filter(Boolean);
  }
  if (!String(raw || '').trim()) return [];
  return String(raw)
    .split(',')
    .map((t) => t.trim())
    .filter(Boolean);
}

async function handleBootstrap(_req, res) {
  const [metadata, today, r2Status, gitStatus, draft] = await Promise.all([
    scanSiteMetadata(EPISODES_ROOT),
    Promise.resolve(suggestDefaults()),
    checkR2Status(process.env),
    getGitStatus(REPO_ROOT).catch((err) => ({
      branch: 'unknown',
      dirtyFiles: [],
      dirtyCount: 0,
      remoteUrl: '',
      repoWebUrl: '',
      error: err.message,
    })),
    loadDraft(),
  ]);
  const { publicBaseUrl, bucket } = r2Config(process.env);
  sendJson(res, 200, {
    nextNumber: metadata.nextNumber,
    today,
    periods: metadata.periods,
    tags: metadata.tags,
    r2Status,
    gitStatus,
    bucket,
    publicBaseUrl,
    siteBaseUrl: SITE_BASE_URL,
    dryRunDefault: process.env.PUBLISH_DRY_RUN === '1',
    draft,
  });
}

async function handleR2Status(_req, res) {
  const status = await checkR2Status(process.env);
  sendJson(res, 200, status);
}

async function handleR2Exists(url, res) {
  const key = url.searchParams.get('key') || '';
  if (!key.trim()) {
    sendJson(res, 400, { error: 'key parameter required' });
    return;
  }
  const result = await checkR2ObjectExists({ env: process.env, key });
  sendJson(res, 200, result);
}

async function handleR2Upload(req, res) {
  const body = await readJsonBody(req);
  const draft = await loadDraft();
  if (!draft.audio?.filename) {
    sendJson(res, 400, { error: 'אין קובץ אודיו שמור בטיוטה. העלה קובץ MP3/M4A קודם.' });
    return;
  }
  const staged = await resolveStagedFile('audio', draft.audio.filename);
  if (!staged) {
    sendJson(res, 400, { error: 'קובץ האודיו לא נמצא באחסון הזמני. העלה אותו מחדש.' });
    return;
  }

  const key = String(body.r2Key || '').trim().replace(/^\/+/, '');
  if (!key) {
    sendJson(res, 400, { error: 'חסר נתיב R2 (r2Key)' });
    return;
  }

  const result = await uploadAudio({
    env: process.env,
    key,
    filePath: staged.path,
    contentType: body.contentType || draft.audio.mimeType || 'audio/mpeg',
    dryRun: false,
  });
  await markAudioUploaded(result.key);
  const { publicBaseUrl } = r2Config(process.env);
  sendJson(res, 200, {
    ok: true,
    key: result.key,
    mode: result.mode,
    audioUrl: `${publicBaseUrl}/${result.key}`,
  });
}

async function handleSpotify(req, res) {
  const body = await readJsonBody(req);
  const data = await fetchSpotifyEpisode(body.url);
  sendJson(res, 200, data);
}

async function handleListEpisodes(_req, res) {
  const episodes = await listExistingEpisodes(EPISODES_ROOT);
  sendJson(res, 200, { episodes });
}

async function handleGetEpisode(id, res) {
  const { publicBaseUrl } = r2Config(process.env);
  try {
    const episode = await loadExistingEpisode({ repoRoot: REPO_ROOT, id, publicBaseUrl });
    sendJson(res, 200, episode);
  } catch (err) {
    const status = /** @type {any} */ (err)?.statusCode || 500;
    sendJson(res, status, { error: err instanceof Error ? err.message : String(err) });
  }
}

async function handleLoadEpisodeIntoDraft(req, res) {
  const body = await readJsonBody(req);
  const { publicBaseUrl } = r2Config(process.env);
  let episode;
  try {
    episode = await loadExistingEpisode({ repoRoot: REPO_ROOT, id: body.id, publicBaseUrl });
  } catch (err) {
    const status = /** @type {any} */ (err)?.statusCode || 500;
    sendJson(res, status, { error: err instanceof Error ? err.message : String(err) });
    return;
  }

  await clearDraft();
  const draft = await saveDraft({
    mode: 'edit',
    editingId: episode.id,
    fields: episode.fields,
    dirty: {
      yearMonth: true,
      slug: true,
      r2Key: true,
      audioUrl: true,
      coverFilename: true,
      title: true,
    },
    cover: null,
    audio: null,
    bodyImages: [],
    existingCover: episode.existingCover,
    existingBodyImages: episode.existingBodyImages,
  });

  sendJson(res, 200, { ok: true, episode, draft });
}

async function handlePreview(req, res) {
  const body = await readJsonBody(req);
  const { publicBaseUrl } = r2Config(process.env);
  const year = String(body.year || suggestDefaults().year);
  const month = String(body.month || suggestDefaults().month).padStart(2, '0');
  const number = String(body.number || '1');
  const audioFile = String(body.audioFile || '').trim();
  const coverFilename = String(body.coverFilename || '').trim();
  const existingImage = String(body.existingImage || '').trim();

  const paths = buildEpisodePaths({
    repoRoot: REPO_ROOT,
    year,
    month,
    number,
    audioFilename: audioFile || undefined,
    r2Key: body.r2Key || undefined,
    slug: body.slug || undefined,
    audioUrl: body.audioUrl || undefined,
    publicBaseUrl,
  });

  const tags = parseTagsInput(body.tags);
  const bodyText = String(body.body || '').replace(/\r\n/g, '\n');
  const bodyHtml = await renderEpisodeMarkdown(bodyText);
  const coverSrc = existingImage && !body.hasStagedCover
    ? existingImage
    : coverFilename
      ? episodeImageSrc(paths.publicImageBase, coverFilename)
      : '';

  const markdown = serializeEpisodeMarkdownDraft({
    title: String(body.title || ''),
    date: String(body.date || ''),
    slug: paths.slug,
    tags,
    image: coverSrc,
    imageCaption: String(body.imageCaption || ''),
    audioUrl: paths.audioUrl,
    audioFile,
    duration: String(body.duration || ''),
    spotify: String(body.spotify || ''),
    period: body.period,
    periodName: String(body.periodName || ''),
    body: bodyText,
  });

  const mdExists = await pathExists(paths.mdPath);

  sendJson(res, 200, {
    bodyHtml,
    markdown,
    paths: {
      slug: paths.slug,
      r2Key: paths.r2Key,
      audioUrl: paths.audioUrl,
      publicImageBase: paths.publicImageBase,
      relMd: paths.relMd,
      relImagesDir: paths.relImagesDir,
      mdExists,
    },
  });
}

async function handleGetDraft(_req, res) {
  const draft = await loadDraft();
  sendJson(res, 200, draft);
}

async function handlePutDraft(req, res) {
  const body = await readJsonBody(req);
  const draft = await saveDraft({
    ...(body.mode !== undefined ? { mode: body.mode } : {}),
    ...(body.editingId !== undefined ? { editingId: body.editingId } : {}),
    fields: body.fields,
    dirty: body.dirty,
    ...(body.existingCover !== undefined ? { existingCover: body.existingCover } : {}),
    ...(body.existingBodyImages !== undefined ? { existingBodyImages: body.existingBodyImages } : {}),
  });
  sendJson(res, 200, { ok: true, updatedAt: draft.updatedAt });
}

async function handleDeleteDraft(_req, res) {
  const draft = await clearDraft();
  sendJson(res, 200, { ok: true, draft });
}

async function handleStageAudio(req, res) {
  const { files } = await parseMultipartToDisk(req);
  const audio = files.find((f) => f.fieldName === 'audio') || files[0];
  if (!audio) {
    for (const f of files) await unlink(f.tempPath).catch(() => {});
    sendJson(res, 400, { error: 'נדרש קובץ אודיו' });
    return;
  }

  let duration = '';
  let durationError = '';
  try {
    duration = await probeDuration(audio.tempPath);
  } catch (err) {
    durationError = err instanceof Error ? err.message : String(err);
  }

  try {
    const staged = await saveStagedAudio(
      {
        tempPath: audio.tempPath,
        filename: audio.filename,
        mimeType: audio.mimeType || 'audio/mpeg',
        size: audio.size,
      },
      duration,
    );
    const suggestedKeyName = sanitizeAudioKeyName(staged.filename, 'audio');
    sendJson(res, 200, {
      ...staged,
      suggestedKeyName,
      durationError,
      previewUrl: `/staging/audio?t=${Date.now()}`,
    });
  } finally {
    for (const f of files) await unlink(f.tempPath).catch(() => {});
  }
}

async function handleStageCover(req, res) {
  const { files } = await parseMultipartToDisk(req, 50 * 1024 * 1024);
  const cover = files.find((f) => f.fieldName === 'cover') || files[0];
  if (!cover) {
    for (const f of files) await unlink(f.tempPath).catch(() => {});
    sendJson(res, 400, { error: 'נדרשת תמונת קאבר' });
    return;
  }
  try {
    const buffer = await readFile(cover.tempPath);
    const staged = await saveStagedCover({
      buffer,
      filename: cover.filename,
      mimeType: cover.mimeType,
    });
    sendJson(res, 200, {
      ...staged,
      previewUrl: `/staging/cover?t=${Date.now()}`,
    });
  } finally {
    for (const f of files) await unlink(f.tempPath).catch(() => {});
  }
}

async function handleStageImages(req, res) {
  const { fields, files } = await parseMultipartToDisk(req, 50 * 1024 * 1024);
  if (!files.length) {
    sendJson(res, 400, { error: 'לא התקבלו תמונות' });
    return;
  }
  const year = fields.year || suggestDefaults().year;
  const month = String(fields.month || suggestDefaults().month).padStart(2, '0');
  const number = fields.number || '1';
  const paths = buildEpisodePaths({ repoRoot: REPO_ROOT, year, month, number });

  const uploaded = [];
  try {
    for (const file of files) {
      const buffer = await readFile(file.tempPath);
      const staged = await saveStagedBodyImage({
        buffer,
        filename: file.filename,
        mimeType: file.mimeType,
      });
      const src = episodeImageSrc(paths.publicImageBase, staged.filename);
      uploaded.push({
        ...staged,
        src,
        previewUrl: `/staging/images/${encodeURIComponent(staged.filename)}?t=${Date.now()}`,
        markdown: `![](${src})`,
      });
    }
    sendJson(res, 200, { images: uploaded });
  } finally {
    for (const f of files) await unlink(f.tempPath).catch(() => {});
  }
}

async function handleDeleteStagedImage(filename, res) {
  const decoded = decodeURIComponent(filename);
  const remaining = await deleteStagedBodyImage(decoded);
  sendJson(res, 200, { ok: true, bodyImages: remaining });
}

async function handlePublishSse(req, res) {
  let body;
  try {
    body = await readJsonBody(req);
  } catch (err) {
    sendJson(res, 400, { error: err instanceof Error ? err.message : 'Invalid JSON' });
    return;
  }

  res.writeHead(200, {
    'Content-Type': 'text/event-stream; charset=utf-8',
    'Cache-Control': 'no-cache, no-transform',
    Connection: 'keep-alive',
    'X-Accel-Buffering': 'no',
  });

  const sendEvent = (event, data) => {
    res.write(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`);
  };

  try {
    const draft = await loadDraft();
    const mode = body.mode === 'edit' ? 'edit' : 'new';
    const dryRun = Boolean(body.dryRun ?? process.env.PUBLISH_DRY_RUN === '1');
    const skipR2Upload = Boolean(body.skipR2Upload);

    /** @type {{ buffer: Buffer, filename: string } | null} */
    let coverArg = null;
    let existingImage = String(body.existingImage || draft.existingCover?.src || '').trim();
    if (draft.cover?.filename) {
      const stagedCover = await resolveStagedFile('cover', draft.cover.filename);
      if (!stagedCover) {
        throw new Error('קובץ התמונה הראשית לא נמצא באחסון הזמני. העלה אותו מחדש.');
      }
      const coverBuffer = await readFile(stagedCover.path);
      coverArg = { buffer: coverBuffer, filename: draft.cover.filename };
      existingImage = '';
    } else if (mode !== 'edit' || !existingImage) {
      throw new Error('חסרה תמונה ראשית (Cover). העלה תמונה לפני פרסום.');
    }

    /** @type {{ path: string, filename: string, contentType?: string } | null} */
    let audioArg = null;
    if (draft.audio?.filename) {
      const stagedAudio = await resolveStagedFile('audio', draft.audio.filename);
      if (stagedAudio) {
        audioArg = {
          path: stagedAudio.path,
          filename: draft.audio.filename,
          contentType: draft.audio.mimeType || 'audio/mpeg',
        };
      }
    }
    if (!dryRun && !skipR2Upload && !audioArg) {
      throw new Error('חסר קובץ אודיו. העלה קובץ MP3/M4A או סמן שימוש בקובץ שכבר קיים ב-R2.');
    }

    const bodyText = String(body.body || '');
    /** @type {Array<{ buffer: Buffer, filename: string }>} */
    const images = [];
    for (const img of draft.bodyImages || []) {
      const stagedImg = await resolveStagedFile('images', img.filename);
      if (!stagedImg) continue;
      // Include staged images that are referenced in body, or all if user kept them
      if (bodyText.includes(img.filename) || body.includeUnusedImages) {
        const buffer = await readFile(stagedImg.path);
        images.push({ buffer, filename: img.filename });
      }
    }

    const result = await publishEpisode({
      repoRoot: REPO_ROOT,
      env: process.env,
      mode,
      year: body.year,
      month: body.month,
      number: body.number,
      title: body.title,
      date: body.date,
      tags: parseTagsInput(body.tags),
      imageCaption: body.imageCaption,
      spotify: body.spotify,
      period: body.period,
      periodName: body.periodName,
      duration: body.duration,
      body: bodyText,
      slug: body.slug,
      r2Key: body.r2Key,
      audioUrl: body.audioUrl,
      audioFile: body.audioFile || draft.audio?.filename || '',
      coverFilename: body.coverFilename || draft.cover?.filename || '',
      existingImage: existingImage || undefined,
      commitMessage: body.commitMessage,
      audio: audioArg,
      cover: coverArg,
      images,
      skipR2Upload,
      runBuild: body.runBuild !== false,
      overwrite: Boolean(body.overwrite || mode === 'edit'),
      dryRun,
      siteBaseUrl: SITE_BASE_URL,
      onEvent: (ev) => sendEvent('step', ev),
    });

    if (!dryRun) {
      await clearDraft();
    }
    sendEvent('done', result);
  } catch (err) {
    const error = err instanceof Error ? err : new Error(String(err));
    sendEvent('error', {
      error: error.message,
      completedSteps: /** @type {any} */ (error).completedSteps || [],
      outputTail: /** @type {any} */ (error).outputTail || '',
    });
  } finally {
    res.end();
  }
}

async function serveStatic(req, res, urlPath) {
  if (urlPath === '/favicon.ico') {
    res.writeHead(204);
    res.end();
    return;
  }

  if (urlPath === '/staging/audio') {
    const draft = await loadDraft();
    if (!draft.audio?.filename) {
      sendJson(res, 404, { error: 'no staged audio' });
      return;
    }
    const staged = await resolveStagedFile('audio', draft.audio.filename);
    if (!staged) {
      sendJson(res, 404, { error: 'staged audio missing' });
      return;
    }
    serveFileWithRange(req, res, staged.path, staged.size, draft.audio.mimeType || contentTypeFor(staged.path));
    return;
  }

  if (urlPath === '/staging/cover') {
    const draft = await loadDraft();
    if (!draft.cover?.filename) {
      sendJson(res, 404, { error: 'no staged cover' });
      return;
    }
    const staged = await resolveStagedFile('cover', draft.cover.filename);
    if (!staged) {
      sendJson(res, 404, { error: 'staged cover missing' });
      return;
    }
    const data = await readFile(staged.path);
    res.writeHead(200, {
      'Content-Type': draft.cover.mimeType || contentTypeFor(staged.path),
      'Cache-Control': 'no-store',
    });
    res.end(data);
    return;
  }

  if (urlPath.startsWith('/staging/images/')) {
    const name = decodeURIComponent(urlPath.slice('/staging/images/'.length));
    const staged = await resolveStagedFile('images', name);
    if (!staged) {
      sendJson(res, 404, { error: 'staged image not found' });
      return;
    }
    const data = await readFile(staged.path);
    res.writeHead(200, {
      'Content-Type': contentTypeFor(staged.path),
      'Cache-Control': 'no-store',
    });
    res.end(data);
    return;
  }

  if (urlPath.startsWith('/images/episodes/')) {
    const imagePath = await resolveEpisodeImage(urlPath);
    if (imagePath) {
      const data = await readFile(imagePath);
      res.writeHead(200, {
        'Content-Type': contentTypeFor(imagePath),
        'Cache-Control': 'no-store',
      });
      res.end(data);
      return;
    }
    sendJson(res, 404, { error: 'image not found' });
    return;
  }

  const safe = path.normalize(urlPath).replace(/^(\.\.[/\\])+/, '');
  const filePath = path.join(PUBLIC_DIR, safe === '/' ? 'index.html' : safe);
  if (!filePath.startsWith(PUBLIC_DIR)) {
    sendJson(res, 403, { error: 'forbidden' });
    return;
  }
  try {
    const data = await readFile(filePath);
    res.writeHead(200, {
      'Content-Type': contentTypeFor(filePath),
      'Cache-Control': 'no-store',
    });
    res.end(data);
  } catch {
    sendJson(res, 404, { error: 'not found' });
  }
}

const server = http.createServer(async (req, res) => {
  try {
    const url = new URL(req.url || '/', `http://${HOST}:${PORT}`);
    const p = url.pathname;

    if (req.method === 'GET' && p === '/api/bootstrap') {
      await handleBootstrap(req, res);
      return;
    }
    if (req.method === 'GET' && p === '/api/episodes') {
      await handleListEpisodes(req, res);
      return;
    }
    if (req.method === 'POST' && p === '/api/episodes/load') {
      await handleLoadEpisodeIntoDraft(req, res);
      return;
    }
    if (req.method === 'GET' && p.startsWith('/api/episodes/')) {
      const id = decodeURIComponent(p.slice('/api/episodes/'.length));
      await handleGetEpisode(id, res);
      return;
    }
    if (req.method === 'GET' && p === '/api/r2/status') {
      await handleR2Status(req, res);
      return;
    }
    if (req.method === 'GET' && p === '/api/r2/exists') {
      await handleR2Exists(url, res);
      return;
    }
    if (req.method === 'POST' && p === '/api/r2/upload') {
      await handleR2Upload(req, res);
      return;
    }
    if (req.method === 'POST' && p === '/api/spotify') {
      await handleSpotify(req, res);
      return;
    }
    if (req.method === 'POST' && p === '/api/preview') {
      await handlePreview(req, res);
      return;
    }
    if (req.method === 'GET' && p === '/api/draft') {
      await handleGetDraft(req, res);
      return;
    }
    if (req.method === 'PUT' && p === '/api/draft') {
      await handlePutDraft(req, res);
      return;
    }
    if (req.method === 'DELETE' && p === '/api/draft') {
      await handleDeleteDraft(req, res);
      return;
    }
    if (req.method === 'POST' && p === '/api/staging/audio') {
      await handleStageAudio(req, res);
      return;
    }
    if (req.method === 'POST' && p === '/api/staging/cover') {
      await handleStageCover(req, res);
      return;
    }
    if (req.method === 'POST' && p === '/api/staging/images') {
      await handleStageImages(req, res);
      return;
    }
    if (req.method === 'DELETE' && p.startsWith('/api/staging/images/')) {
      await handleDeleteStagedImage(p.slice('/api/staging/images/'.length), res);
      return;
    }
    if (req.method === 'POST' && p === '/api/publish') {
      await handlePublishSse(req, res);
      return;
    }
    if (req.method === 'GET') {
      await serveStatic(req, res, p);
      return;
    }
    sendJson(res, 405, { error: 'method not allowed' });
  } catch (err) {
    console.error(err);
    sendJson(res, 500, { error: err instanceof Error ? err.message : String(err) });
  }
});

server.listen(PORT, HOST, () => {
  console.log(`Kedma Episode Publisher listening on http://${HOST}:${PORT}`);
  console.log(`Repo root: ${REPO_ROOT}`);
  if (process.env.PUBLISH_DRY_RUN === '1') {
    console.log('PUBLISH_DRY_RUN=1 — R2 upload, build, and git push will be skipped.');
  }
});
