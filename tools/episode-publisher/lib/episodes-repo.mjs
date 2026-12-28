import { readdir, readFile, stat } from 'node:fs/promises';
import path from 'node:path';

const EPISODE_ID_RE = /^(\d{4})\/(\d{2})\/([A-Za-z0-9_-]+)$/;

/**
 * Unquote a YAML scalar only when BOTH opening and closing quotes match.
 * Preserves unpaired trailing apostrophes like `קמברידג'`.
 * @param {string} value
 * @returns {string}
 */
function unquoteScalar(value) {
  const s = String(value ?? '').trim();
  if (s.length >= 2 && s.startsWith('"') && s.endsWith('"')) {
    try {
      return JSON.parse(s);
    } catch {
      return s.slice(1, -1);
    }
  }
  if (s.length >= 2 && s.startsWith("'") && s.endsWith("'")) {
    return s.slice(1, -1).replace(/''/g, "'");
  }
  return s;
}

/**
 * Parse a Kedma episode markdown file into frontmatter fields + normalized body.
 * @param {string} raw
 */
export function parseEpisodeFile(raw) {
  const text = String(raw ?? '').replace(/^\uFEFF/, '');
  const match = text.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n?([\s\S]*)$/);
  if (!match) {
    throw new Error('קובץ הפרק אינו מכיל frontmatter תקין');
  }

  const frontmatter = match[1];
  const rawBody = match[2].replace(/\r\n/g, '\n');
  // Strip the single blank separator line between `---` and body (matching serializeEpisodeMarkdown)
  const body = rawBody.replace(/^\n/, '');

  const fields = {
    title: '',
    date: '',
    slug: '',
    tags: /** @type {string[]} */ ([]),
    image: '',
    imageCaption: '',
    audioUrl: '',
    audioFile: '',
    duration: '',
    spotify: '',
    period: /** @type {number | ''} */ (''),
    periodName: '',
  };

  const lines = frontmatter.split(/\r?\n/);
  let inTagsList = false;

  for (const line of lines) {
    const keyMatch = line.match(/^([a-zA-Z0-9_]+):(.*)$/);
    if (keyMatch) {
      const [, key, restRaw] = keyMatch;
      const rest = restRaw.trim();
      inTagsList = false;

      if (key === 'tags') {
        if (rest.startsWith('[') && rest.endsWith(']')) {
          try {
            const parsed = JSON.parse(rest);
            fields.tags = Array.isArray(parsed)
              ? parsed.map((t) => String(t).trim()).filter(Boolean)
              : [];
          } catch {
            const inner = rest.slice(1, -1).trim();
            fields.tags = inner
              ? inner
                  .split(',')
                  .map((t) => unquoteScalar(t.trim()))
                  .filter(Boolean)
              : [];
          }
        } else {
          fields.tags = [];
          inTagsList = true;
        }
        continue;
      }

      if (key === 'period') {
        const val = unquoteScalar(rest);
        if (val !== '') {
          const num = Number(val);
          fields.period = Number.isFinite(num) ? num : '';
        }
        continue;
      }

      if (key in fields) {
        fields[key] = unquoteScalar(rest);
      }
      continue;
    }

    if (inTagsList && /^\s*-\s+/.test(line)) {
      const val = unquoteScalar(line.replace(/^\s*-\s+/, ''));
      if (val) fields.tags.push(val);
    } else if (line.trim() !== '') {
      inTagsList = false;
    }
  }

  return { ...fields, body };
}

/**
 * Validate and split an episode id like `2026/11/79` or `2018/11/blog-post_29`.
 * Rejects path traversal and unexpected characters.
 * @param {string} id
 */
export function parseEpisodeId(id) {
  const normalized = String(id || '').trim().replace(/^\/+|\/+$/g, '').replace(/\.md$/i, '');
  const match = normalized.match(EPISODE_ID_RE);
  if (!match) {
    const err = new Error(`מזהה פרק לא תקין: ${id}`);
    /** @type {any} */ (err).statusCode = 400;
    throw err;
  }
  const [, year, month, number] = match;
  return { id: `${year}/${month}/${number}`, year, month, number };
}

/**
 * List all existing episodes under `src/content/episodes`, sorted newest first.
 * @param {string} episodesRoot
 */
export async function listExistingEpisodes(episodesRoot) {
  /** @type {Array<{ id: string, year: string, month: string, number: string, title: string, date: string, slug: string, periodName: string, tagsCount: number, tags: string[], image: string, duration: string, hasSpotify: boolean }>} */
  const items = [];

  async function walk(dir) {
    let entries;
    try {
      entries = await readdir(dir, { withFileTypes: true });
    } catch (err) {
      if (err && err.code === 'ENOENT') return;
      throw err;
    }
    for (const entry of entries) {
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) {
        await walk(full);
        continue;
      }
      if (!entry.isFile() || !entry.name.endsWith('.md')) continue;
      const rel = path.relative(episodesRoot, full).split(path.sep).join('/');
      const id = rel.replace(/\.md$/i, '');
      const parts = id.match(EPISODE_ID_RE);
      if (!parts) continue;
      const [, year, month, number] = parts;

      const raw = await readFile(full, 'utf8');
      let parsed;
      try {
        parsed = parseEpisodeFile(raw);
      } catch {
        continue;
      }

      items.push({
        id,
        year,
        month,
        number,
        title: parsed.title || number,
        date: parsed.date || `${year}-${month}-01`,
        slug: parsed.slug || `${year}/${month}/${number}.html`,
        periodName: parsed.periodName || '',
        tagsCount: parsed.tags.length,
        tags: parsed.tags,
        image: parsed.image || '',
        duration: parsed.duration || '',
        hasSpotify: Boolean(parsed.spotify),
      });
    }
  }

  await walk(episodesRoot);

  items.sort((a, b) => {
    const dateCmp = String(b.date).localeCompare(String(a.date));
    if (dateCmp !== 0) return dateCmp;
    const aNum = /^\d+$/.test(a.number) ? Number(a.number) : NaN;
    const bNum = /^\d+$/.test(b.number) ? Number(b.number) : NaN;
    if (Number.isFinite(aNum) && Number.isFinite(bNum) && aNum !== bNum) {
      return bNum - aNum;
    }
    return b.id.localeCompare(a.id);
  });

  return items;
}

/**
 * Derive R2 object key from an episode's audioUrl.
 * @param {string} audioUrl
 * @param {string} publicBaseUrl
 * @returns {string}
 */
function deriveR2Key(audioUrl, publicBaseUrl) {
  const url = String(audioUrl || '').trim();
  if (!url) return '';
  const base = String(publicBaseUrl || 'https://audio.kedma.xyz').replace(/\/$/, '');
  if (url.startsWith(`${base}/`)) {
    return url.slice(base.length + 1).replace(/^\/+/, '');
  }
  try {
    return new URL(url).pathname.replace(/^\/+/, '');
  } catch {
    return '';
  }
}

/**
 * Load a single existing episode and discover its cover/body images in `public/images/episodes/...`.
 * @param {{ repoRoot: string, id: string, publicBaseUrl?: string }} options
 */
export async function loadExistingEpisode({ repoRoot, id, publicBaseUrl = 'https://audio.kedma.xyz' }) {
  const { id: cleanId, year, month, number } = parseEpisodeId(id);
  const relMd = path.join('src', 'content', 'episodes', year, month, `${number}.md`);
  const mdPath = path.join(repoRoot, relMd);

  let raw;
  try {
    raw = await readFile(mdPath, 'utf8');
  } catch (err) {
    if (err && err.code === 'ENOENT') {
      const notFound = new Error(`פרק לא נמצא: ${relMd}`);
      /** @type {any} */ (notFound).statusCode = 404;
      throw notFound;
    }
    throw err;
  }

  const parsed = parseEpisodeFile(raw);
  const r2Key = deriveR2Key(parsed.audioUrl, publicBaseUrl);
  const coverFilename = parsed.image ? path.basename(parsed.image) : '';
  const publicImageBase = `/images/episodes/${year}/${month}/${number}`;
  const imagesDir = path.join(repoRoot, 'public', 'images', 'episodes', year, month, number);

  /** @type {{ filename: string, src: string, size: number, existsInRepo: true } | null} */
  let existingCover = null;
  /** @type {Array<{ filename: string, src: string, size: number, existsInRepo: true }>} */
  const existingBodyImages = [];

  if (parsed.image) {
    let coverSize = 0;
    try {
      const coverPath = path.join(repoRoot, 'public', parsed.image.replace(/^\/+/, ''));
      const info = await stat(coverPath);
      coverSize = info.size;
    } catch {
      coverSize = 0;
    }
    existingCover = {
      filename: coverFilename,
      src: parsed.image,
      size: coverSize,
      existsInRepo: true,
    };
  }

  try {
    const entries = await readdir(imagesDir, { withFileTypes: true });
    for (const entry of entries) {
      if (!entry.isFile()) continue;
      if (entry.name.startsWith('.')) continue;
      if (coverFilename && entry.name === coverFilename) continue;
      const full = path.join(imagesDir, entry.name);
      const info = await stat(full);
      existingBodyImages.push({
        filename: entry.name,
        src: `${publicImageBase}/${entry.name}`,
        size: info.size,
        existsInRepo: true,
      });
    }
    existingBodyImages.sort((a, b) => a.filename.localeCompare(b.filename));
  } catch (err) {
    if (!err || err.code !== 'ENOENT') throw err;
  }

  return {
    id: cleanId,
    relMd: relMd.split(path.sep).join('/'),
    fields: {
      number,
      year,
      month,
      date: parsed.date,
      title: parsed.title,
      spotify: parsed.spotify,
      period: parsed.period === '' ? '' : String(parsed.period),
      periodName: parsed.periodName,
      tags: parsed.tags,
      duration: parsed.duration,
      audioFile: parsed.audioFile,
      r2Key,
      audioUrl: parsed.audioUrl,
      slug: parsed.slug || `${year}/${month}/${number}.html`,
      coverFilename,
      image: parsed.image,
      imageCaption: parsed.imageCaption,
      body: parsed.body,
    },
    existingCover,
    existingBodyImages,
  };
}
