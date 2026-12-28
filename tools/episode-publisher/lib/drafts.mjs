import { mkdir, readFile, writeFile, rm, access, stat } from 'node:fs/promises';
import { constants as fsConstants } from 'node:fs';
import path from 'node:path';
import { tmpdir } from 'node:os';

export const DEFAULT_STAGING_ROOT = path.join(tmpdir(), 'kedma-episode-staging', 'current');

function draftFilePath(root = DEFAULT_STAGING_ROOT) {
  return path.join(root, 'draft.json');
}

function subdirFor(kind, root = DEFAULT_STAGING_ROOT) {
  if (kind === 'cover') return path.join(root, 'cover');
  if (kind === 'audio') return path.join(root, 'audio');
  if (kind === 'images') return path.join(root, 'images');
  throw new Error(`Invalid staging kind: ${kind}`);
}

export function sanitizeImageFilename(filename) {
  const base = path.basename(String(filename || 'image.png'));
  return base.replace(/[^\w.\u0590-\u05FFa-zA-Z0-9_-]+/g, '_') || 'image.png';
}

export function sanitizeOriginalFilename(filename) {
  const base = path.basename(String(filename || 'file'));
  return base.replace(/[\x00-\x1f\x7f/\\]/g, '_') || 'file';
}

async function exists(p) {
  try {
    await access(p, fsConstants.F_OK);
    return true;
  } catch {
    return false;
  }
}

function emptyDraft() {
  return {
    mode: 'new',
    editingId: null,
    fields: {},
    dirty: {},
    cover: null,
    audio: null,
    bodyImages: [],
    existingCover: null,
    existingBodyImages: [],
    updatedAt: null,
  };
}

/**
 * Load the persisted local draft (pruning references to any missing staged files).
 * @param {string} [root]
 */
export async function loadDraft(root = DEFAULT_STAGING_ROOT) {
  const file = draftFilePath(root);
  if (!(await exists(file))) return emptyDraft();
  try {
    const raw = await readFile(file, 'utf8');
    const parsed = JSON.parse(raw);
    const draft = {
      ...emptyDraft(),
      ...parsed,
      mode: parsed?.mode === 'edit' ? 'edit' : 'new',
      editingId: typeof parsed?.editingId === 'string' ? parsed.editingId : null,
      fields: parsed?.fields && typeof parsed.fields === 'object' ? parsed.fields : {},
      dirty: parsed?.dirty && typeof parsed.dirty === 'object' ? parsed.dirty : {},
      bodyImages: Array.isArray(parsed?.bodyImages) ? parsed.bodyImages : [],
      existingCover: parsed?.existingCover && typeof parsed.existingCover === 'object' ? parsed.existingCover : null,
      existingBodyImages: Array.isArray(parsed?.existingBodyImages) ? parsed.existingBodyImages : [],
    };
    if (draft.cover?.filename && !(await exists(path.join(subdirFor('cover', root), path.basename(draft.cover.filename))))) {
      draft.cover = null;
    }
    if (draft.audio?.filename && !(await exists(path.join(subdirFor('audio', root), path.basename(draft.audio.filename))))) {
      draft.audio = null;
    }
    const validImages = [];
    for (const img of draft.bodyImages) {
      if (img?.filename && (await exists(path.join(subdirFor('images', root), path.basename(img.filename))))) {
        validImages.push(img);
      }
    }
    draft.bodyImages = validImages;
    return draft;
  } catch {
    return emptyDraft();
  }
}

/**
 * Save draft metadata JSON.
 * @param {Partial<ReturnType<typeof emptyDraft>>} patch
 * @param {string} [root]
 */
export async function saveDraft(patch, root = DEFAULT_STAGING_ROOT) {
  const current = await loadDraft(root);
  const next = {
    ...current,
    ...(patch.mode !== undefined ? { mode: patch.mode === 'edit' ? 'edit' : 'new' } : {}),
    ...(patch.editingId !== undefined ? { editingId: patch.editingId } : {}),
    ...(patch.fields !== undefined ? { fields: patch.fields } : {}),
    ...(patch.dirty !== undefined ? { dirty: patch.dirty } : {}),
    ...(patch.cover !== undefined ? { cover: patch.cover } : {}),
    ...(patch.audio !== undefined ? { audio: patch.audio } : {}),
    ...(patch.bodyImages !== undefined ? { bodyImages: patch.bodyImages } : {}),
    ...(patch.existingCover !== undefined ? { existingCover: patch.existingCover } : {}),
    ...(patch.existingBodyImages !== undefined ? { existingBodyImages: patch.existingBodyImages } : {}),
    updatedAt: new Date().toISOString(),
  };
  await mkdir(root, { recursive: true });
  await writeFile(draftFilePath(root), JSON.stringify(next, null, 2), 'utf8');
  return next;
}

/**
 * @param {{ buffer: Buffer, filename: string, mimeType?: string }} file
 * @param {string} [root]
 */
export async function saveStagedCover(file, root = DEFAULT_STAGING_ROOT) {
  const dir = subdirFor('cover', root);
  await rm(dir, { recursive: true, force: true });
  await mkdir(dir, { recursive: true });
  const filename = sanitizeImageFilename(file.filename);
  const dest = path.join(dir, filename);
  await writeFile(dest, file.buffer);
  const cover = {
    filename,
    mimeType: file.mimeType || 'image/jpeg',
    size: file.buffer.length,
  };
  await saveDraft({ cover }, root);
  return cover;
}

/**
 * @param {{ tempPath: string, filename: string, mimeType?: string, size?: number }} file
 * @param {string} duration
 * @param {string} [root]
 */
export async function saveStagedAudio(file, duration, root = DEFAULT_STAGING_ROOT) {
  const dir = subdirFor('audio', root);
  await rm(dir, { recursive: true, force: true });
  await mkdir(dir, { recursive: true });
  const filename = sanitizeOriginalFilename(file.filename);
  const dest = path.join(dir, filename);
  const buf = await readFile(file.tempPath);
  await writeFile(dest, buf);
  const audio = {
    filename,
    mimeType: file.mimeType || 'audio/mpeg',
    size: file.size ?? buf.length,
    duration: duration || '',
    uploadedR2Key: null,
  };
  await saveDraft({ audio }, root);
  return audio;
}

/**
 * Record that the currently staged audio file has been uploaded to a given R2 key.
 * @param {string} r2Key
 * @param {string} [root]
 */
export async function markAudioUploaded(r2Key, root = DEFAULT_STAGING_ROOT) {
  const draft = await loadDraft(root);
  if (!draft.audio) return draft;
  draft.audio = { ...draft.audio, uploadedR2Key: r2Key };
  return saveDraft({ audio: draft.audio }, root);
}

/**
 * @param {{ buffer: Buffer, filename: string, mimeType?: string }} file
 * @param {string} [root]
 */
export async function saveStagedBodyImage(file, root = DEFAULT_STAGING_ROOT) {
  const dir = subdirFor('images', root);
  await mkdir(dir, { recursive: true });
  const filename = sanitizeImageFilename(file.filename);
  const dest = path.join(dir, filename);
  await writeFile(dest, file.buffer);
  const info = {
    filename,
    mimeType: file.mimeType || 'image/jpeg',
    size: file.buffer.length,
  };
  const draft = await loadDraft(root);
  const filtered = draft.bodyImages.filter((item) => item.filename !== filename);
  filtered.push(info);
  await saveDraft({ bodyImages: filtered }, root);
  return info;
}

/**
 * @param {string} filename
 * @param {string} [root]
 */
export async function deleteStagedBodyImage(filename, root = DEFAULT_STAGING_ROOT) {
  const safe = path.basename(String(filename || ''));
  const dir = subdirFor('images', root);
  const target = path.join(dir, safe);
  if (target.startsWith(dir)) {
    await rm(target, { force: true });
  }
  const draft = await loadDraft(root);
  const next = draft.bodyImages.filter((item) => item.filename !== safe);
  await saveDraft({ bodyImages: next }, root);
  return next;
}

/**
 * Clear the active draft and all staged files.
 * @param {string} [root]
 */
export async function clearDraft(root = DEFAULT_STAGING_ROOT) {
  await rm(root, { recursive: true, force: true });
  return emptyDraft();
}

/**
 * Resolve a staged file safely on disk.
 * @param {'cover'|'audio'|'images'} kind
 * @param {string} filename
 * @param {string} [root]
 */
export async function resolveStagedFile(kind, filename, root = DEFAULT_STAGING_ROOT) {
  const dir = subdirFor(kind, root);
  const safe = path.basename(String(filename || ''));
  if (!safe || safe === '.' || safe === '..') return null;
  const full = path.join(dir, safe);
  if (!full.startsWith(dir)) return null;
  if (!(await exists(full))) return null;
  const info = await stat(full);
  return { path: full, filename: safe, size: info.size };
}
