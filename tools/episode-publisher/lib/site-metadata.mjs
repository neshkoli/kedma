import { readdir, readFile } from 'node:fs/promises';
import path from 'node:path';

/**
 * Parse YAML frontmatter fields relevant for site metadata discovery.
 * Supports both inline array tags (`tags: ["a", "b"]`) and multiline list tags (`- a`).
 * @param {string} raw
 * @returns {{ period?: number, periodName?: string, tags: string[] }}
 */
export function parseEpisodeMetadata(raw) {
  const match = raw.match(/^---\r?\n([\s\S]*?)\r?\n---/);
  if (!match) return { tags: [] };

  const lines = match[1].split(/\r?\n/);
  /** @type {number | undefined} */
  let period;
  /** @type {string | undefined} */
  let periodName;
  /** @type {string[]} */
  const tags = [];
  let inTagsList = false;

  for (const line of lines) {
    if (line.startsWith('period:')) {
      inTagsList = false;
      const val = unquoteScalar(line.slice(7).trim());
      const num = Number(val);
      if (Number.isFinite(num)) period = num;
    } else if (line.startsWith('periodName:')) {
      inTagsList = false;
      const val = unquoteScalar(line.slice(11).trim());
      if (val) periodName = val;
    } else if (line.startsWith('tags:')) {
      const rest = line.slice(5).trim();
      if (rest.startsWith('[') && rest.endsWith(']')) {
        inTagsList = false;
        try {
          const parsed = JSON.parse(rest);
          if (Array.isArray(parsed)) {
            for (const item of parsed) {
              const s = String(item).trim();
              if (s) tags.push(s);
            }
          }
        } catch {
          const inner = rest.slice(1, -1).trim();
          if (inner) {
            for (const item of inner.split(',')) {
              const s = unquoteScalar(item.trim());
              if (s) tags.push(s);
            }
          }
        }
      } else {
        inTagsList = true;
      }
    } else if (inTagsList && /^\s*-\s+/.test(line)) {
      const val = unquoteScalar(line.replace(/^\s*-\s+/, '').trim());
      if (val) tags.push(val);
    } else if (line.trim() !== '') {
      inTagsList = false;
    }
  }

  return { period, periodName, tags };
}

function unquoteScalar(value) {
  if ((value.startsWith('"') && value.endsWith('"')) || (value.startsWith("'") && value.endsWith("'"))) {
    try {
      if (value.startsWith('"')) return JSON.parse(value);
    } catch {
      // fall through
    }
    return value.slice(1, -1).trim();
  }
  return value.trim();
}

/**
 * Pick a representative numeric period year for a periodName.
 * Filters out obvious century-number typos (e.g., 15) when values >= 100 or <= -100 exist.
 * @param {number[]} values
 * @returns {number}
 */
function representativePeriod(values) {
  if (!values.length) return 0;
  const hasFullYear = values.some((v) => Math.abs(v) >= 100);
  const filtered = hasFullYear ? values.filter((v) => Math.abs(v) >= 100 || v === 0 || (v > 0 && v < 100 && !values.some((x) => x >= 100))) : values;
  const pool = (filtered.length ? filtered : values).slice().sort((a, b) => a - b);
  return pool[Math.floor((pool.length - 1) / 2)];
}

/**
 * Walk src/content/episodes and return nextNumber, periods, and tags.
 * @param {string} episodesRoot
 * @returns {Promise<{ nextNumber: number, periods: Array<{ periodName: string, period: number }>, tags: string[] }>}
 */
export async function scanSiteMetadata(episodesRoot) {
  let maxNumber = 0;
  /** @type {Map<string, number[]>} */
  const periodMap = new Map();
  /** @type {Set<string>} */
  const tagSet = new Set();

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
      const base = entry.name.replace(/\.md$/i, '');
      if (/^\d+$/.test(base)) {
        maxNumber = Math.max(maxNumber, Number(base));
      }
      const raw = await readFile(full, 'utf8');
      const meta = parseEpisodeMetadata(raw);
      if (meta.periodName && meta.period !== undefined) {
        const list = periodMap.get(meta.periodName) || [];
        list.push(meta.period);
        periodMap.set(meta.periodName, list);
      }
      for (const tag of meta.tags) {
        tagSet.add(tag);
      }
    }
  }

  await walk(episodesRoot);

  const periods = [...periodMap.entries()]
    .map(([periodName, values]) => ({
      periodName,
      period: representativePeriod(values),
    }))
    .sort((a, b) => a.period - b.period || a.periodName.localeCompare(b.periodName, 'he'));

  const tags = [...tagSet].sort((a, b) => a.localeCompare(b, 'he'));

  return {
    nextNumber: maxNumber + 1,
    periods,
    tags,
  };
}
