import { formatDuration } from './duration.mjs';

const ALLOWED_SPOTIFY_HOSTS = new Set([
  'open.spotify.com',
  'podcasters.spotify.com',
  'spotify.link',
]);

/**
 * Validate that a URL is an HTTPS Spotify episode URL (prevents SSRF).
 * @param {string} rawUrl
 * @returns {URL}
 */
export function validateSpotifyUrl(rawUrl) {
  const trimmed = String(rawUrl || '').trim();
  if (!trimmed) throw new Error('נא להזין קישור לספוטיפיי');
  let parsed;
  try {
    parsed = new URL(trimmed);
  } catch {
    throw new Error('קישור ספוטיפיי לא תקין');
  }
  if (parsed.protocol !== 'https:') {
    throw new Error('קישור ספוטיפיי חייב להתחיל ב-https://');
  }
  if (!ALLOWED_SPOTIFY_HOSTS.has(parsed.hostname.toLowerCase())) {
    throw new Error(`דומיין לא נתמך: ${parsed.hostname} (יש להזין קישור מ-open.spotify.com)`);
  }
  return parsed;
}

/**
 * Decode common HTML entities.
 * @param {string} input
 * @returns {string}
 */
function decodeHtmlEntities(input) {
  return String(input || '')
    .replace(/&nbsp;/gi, ' ')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;|&apos;/gi, "'")
    .replace(/&#x([0-9a-fA-F]+);/g, (_, hex) => {
      const code = Number.parseInt(hex, 16);
      return Number.isFinite(code) ? String.fromCodePoint(code) : _;
    })
    .replace(/&#(\d+);/g, (_, dec) => {
      const code = Number.parseInt(dec, 10);
      return Number.isFinite(code) ? String.fromCodePoint(code) : _;
    })
    .replace(/&amp;/gi, '&');
}

/**
 * Convert Spotify's htmlDescription into clean Kedma-style Markdown.
 * Uses two-space line breaks (`  \n`) for `<br>` matching Kedma episode files.
 * @param {string} html
 * @returns {string}
 */
export function htmlDescriptionToMarkdown(html) {
  if (!html) return '';
  let text = String(html).replace(/\r\n/g, '\n');

  // Anchor tags -> Markdown links
  text = text.replace(/<a\b[^>]*href=["']([^"']+)["'][^>]*>([\s\S]*?)<\/a>/gi, (_, href, inner) => {
    const cleanHref = decodeHtmlEntities(href).trim();
    const cleanText = decodeHtmlEntities(inner.replace(/<[^>]+>/g, '')).trim();
    if (!cleanText || cleanText === cleanHref) {
      return `[${cleanHref}](${cleanHref})`;
    }
    return `[${cleanText}](${cleanHref})`;
  });

  // Inline emphasis
  text = text.replace(/<(strong|b)\b[^>]*>([\s\S]*?)<\/\1>/gi, '**$2**');
  text = text.replace(/<(em|i)\b[^>]*>([\s\S]*?)<\/\1>/gi, '*$2*');

  // Lists
  text = text.replace(/<li\b[^>]*>([\s\S]*?)<\/li>/gi, '- $1\n');
  text = text.replace(/<\/?(ul|ol)\b[^>]*>/gi, '\n');

  // Line breaks and paragraphs
  text = text.replace(/<br\s*\/?>\s*/gi, '  \n');
  text = text.replace(/<\/p>\s*<p\b[^>]*>/gi, '\n\n');
  text = text.replace(/<\/?(p|div|span)\b[^>]*>/gi, '\n\n');

  // Drop remaining HTML tags
  text = text.replace(/<[^>]+>/g, '');

  // Decode entities
  text = decodeHtmlEntities(text);

  // Clean up whitespace while keeping Markdown two-space line breaks
  text = text
    .split('\n')
    .map((line) => {
      const hasHardBreak = / {2,}$/.test(line);
      const trimmed = line.trim();
      if (!trimmed) return '';
      return hasHardBreak ? `${trimmed}  ` : trimmed;
    })
    .join('\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();

  return text;
}

/**
 * Extract Spotify episode metadata from fetched HTML.
 * Priority: initialState base64 JSON -> JSON-LD PodcastEpisode -> meta tags.
 * @param {string} html
 * @param {string} sourceUrl
 * @returns {{ url: string, title: string, bodyMarkdown: string, duration: string, releaseDate: string }}
 */
export function parseSpotifyEpisodeHtml(html, sourceUrl) {
  let title = '';
  let bodyMarkdown = '';
  let duration = '';
  let releaseDate = '';

  // 1) Spotify initialState (contains full htmlDescription + duration + releaseDate)
  const stateMatch = html.match(/<script\s+id=["']initialState["'][^>]*>([^<]+)<\/script>/i);
  if (stateMatch?.[1]) {
    try {
      const decoded = Buffer.from(stateMatch[1].trim(), 'base64').toString('utf8');
      const state = JSON.parse(decoded);
      const items = state?.entities?.items || {};
      const episodeKey = Object.keys(items).find((k) => k.startsWith('spotify:episode:'));
      const entity = episodeKey ? items[episodeKey] : null;
      if (entity) {
        if (typeof entity.name === 'string') title = entity.name.trim();
        if (typeof entity.htmlDescription === 'string' && entity.htmlDescription.trim()) {
          bodyMarkdown = htmlDescriptionToMarkdown(entity.htmlDescription);
        } else if (typeof entity.description === 'string' && entity.description.trim()) {
          bodyMarkdown = entity.description.trim();
        }
        const totalMs = entity?.duration?.totalMilliseconds;
        if (Number.isFinite(totalMs) && totalMs > 0) {
          duration = formatDuration(totalMs / 1000);
        }
        const iso = entity?.releaseDate?.isoString;
        if (typeof iso === 'string' && /^\d{4}-\d{2}-\d{2}/.test(iso)) {
          releaseDate = iso.slice(0, 10);
        }
      }
    } catch {
      // fall through to JSON-LD / meta fallback
    }
  }

  // 2) JSON-LD PodcastEpisode fallback
  if (!title || !bodyMarkdown) {
    const ldMatches = [...html.matchAll(/<script\s+type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi)];
    for (const m of ldMatches) {
      try {
        const data = JSON.parse(m[1]);
        if (data?.['@type'] === 'PodcastEpisode') {
          if (!title && typeof data.name === 'string') title = data.name.trim();
          if (!bodyMarkdown && typeof data.description === 'string') {
            bodyMarkdown = cleanMetaDescription(data.description);
          }
          break;
        }
      } catch {
        // ignore invalid JSON-LD block
      }
    }
  }

  // 3) OpenGraph / meta fallback
  if (!title) {
    const ogTitle = matchMetaContent(html, 'property', 'og:title');
    if (ogTitle) title = decodeHtmlEntities(ogTitle).trim();
  }
  if (!bodyMarkdown) {
    const metaDesc =
      matchMetaContent(html, 'name', 'description') ||
      matchMetaContent(html, 'property', 'og:description');
    if (metaDesc) bodyMarkdown = cleanMetaDescription(decodeHtmlEntities(metaDesc));
  }
  if (!duration) {
    const metaDur = matchMetaContent(html, 'name', 'music:duration');
    if (metaDur && Number.isFinite(Number(metaDur)) && Number(metaDur) > 0) {
      duration = formatDuration(Number(metaDur));
    }
  }
  if (!releaseDate) {
    const metaDate = matchMetaContent(html, 'name', 'music:release_date');
    if (metaDate && /^\d{4}-\d{2}-\d{2}/.test(metaDate)) {
      releaseDate = metaDate.slice(0, 10);
    }
  }

  return {
    url: sourceUrl,
    title,
    bodyMarkdown,
    duration,
    releaseDate,
  };
}

function matchMetaContent(html, attr, key) {
  const re1 = new RegExp(`<meta\\s+[^>]*${attr}=["']${key}["'][^>]*content=["']([^"']*)["']`, 'i');
  const re2 = new RegExp(`<meta\\s+[^>]*content=["']([^"']*)["'][^>]*${attr}=["']${key}["']`, 'i');
  return html.match(re1)?.[1] ?? html.match(re2)?.[1] ?? '';
}

function cleanMetaDescription(desc) {
  return String(desc || '')
    .replace(/^Listen to this episode from .+? on Spotify\.\s*/i, '')
    .trim();
}

/**
 * Fetch and parse metadata for a Spotify episode URL.
 * @param {string} rawUrl
 * @returns {Promise<{ url: string, title: string, bodyMarkdown: string, duration: string, releaseDate: string }>}
 */
export async function fetchSpotifyEpisode(rawUrl) {
  const validated = validateSpotifyUrl(rawUrl);
  const response = await fetch(validated.toString(), {
    headers: {
      'User-Agent': 'Mozilla/5.0',
    },
    redirect: 'follow',
  });

  if (!response.ok) {
    throw new Error(`שגיאה בגישה לספוטיפיי (HTTP ${response.status})`);
  }

  const finalUrl = response.url || validated.toString();
  validateSpotifyUrl(finalUrl);
  const html = await response.text();
  const parsed = parseSpotifyEpisodeHtml(html, validated.toString());

  if (!parsed.title && !parsed.bodyMarkdown) {
    throw new Error('לא הצלחנו לחלץ כותרת או תיאור מהקישור. ודא שהפרק ציבורי בספוטיפיי.');
  }

  return parsed;
}
