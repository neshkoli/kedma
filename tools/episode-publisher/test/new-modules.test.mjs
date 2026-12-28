import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { htmlDescriptionToMarkdown, parseSpotifyEpisodeHtml, validateSpotifyUrl } from '../lib/spotify.mjs';
import { parseEpisodeMetadata, scanSiteMetadata } from '../lib/site-metadata.mjs';
import { renderEpisodeMarkdown } from '../lib/markdown-preview.mjs';
import { mkdtemp, mkdir, writeFile } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';

describe('spotify helpers', () => {
  it('validates allowed Spotify HTTPS hosts', () => {
    assert.ok(validateSpotifyUrl('https://open.spotify.com/episode/6TjzPBJHGezI2oxH4tXXFR'));
    assert.throws(() => validateSpotifyUrl('http://open.spotify.com/episode/123'));
    assert.throws(() => validateSpotifyUrl('https://evil.example.com/episode/123'));
  });

  it('converts htmlDescription to Kedma-style Markdown', () => {
    const md = htmlDescriptionToMarkdown(
      '<p>שורה ראשונה<br />שורה שנייה &amp; <strong>חשוב</strong></p><p><a href="https://example.com">קישור</a></p>',
    );
    assert.equal(md, 'שורה ראשונה  \nשורה שנייה & **חשוב**\n\n[קישור](https://example.com)');
  });

  it('parses base64 initialState JSON from Spotify HTML', () => {
    const payload = {
      entities: {
        items: {
          'spotify:episode:abc': {
            name: ' פרק 80 • בדיקה ',
            htmlDescription: '<p>פסקה ראשונה<br />שורה שניה</p>',
            duration: { totalMilliseconds: 2543000 },
            releaseDate: { isoString: '2026-12-28T10:00:00Z' },
          },
        },
      },
    };
    const b64 = Buffer.from(JSON.stringify(payload), 'utf8').toString('base64');
    const html = `<html><head></head><body><script id="initialState" type="text/plain">${b64}</script></body></html>`;
    const parsed = parseSpotifyEpisodeHtml(html, 'https://open.spotify.com/episode/abc');
    assert.equal(parsed.title, 'פרק 80 • בדיקה');
    assert.equal(parsed.bodyMarkdown, 'פסקה ראשונה  \nשורה שניה');
    assert.equal(parsed.duration, '00:42:23');
    assert.equal(parsed.releaseDate, '2026-12-28');
  });

  it('falls back to JSON-LD PodcastEpisode', () => {
    const ld = JSON.stringify({
      '@type': 'PodcastEpisode',
      name: 'פרק 81 • פולבק',
      description: 'Listen to this episode from קדמא Kedma on Spotify. תיאור הפרק.',
    });
    const html = `<script type="application/ld+json">${ld}</script>`;
    const parsed = parseSpotifyEpisodeHtml(html, 'https://open.spotify.com/episode/xyz');
    assert.equal(parsed.title, 'פרק 81 • פולבק');
    assert.equal(parsed.bodyMarkdown, 'תיאור הפרק.');
  });
});

describe('site-metadata helpers', () => {
  it('parses inline and multiline tags and periods', () => {
    const inline = parseEpisodeMetadata('---\ntags: ["ירושלים", "משנה"]\nperiod: 1480\nperiodName: המאה ה-15\n---\nbody');
    assert.deepEqual(inline.tags, ['ירושלים', 'משנה']);
    assert.equal(inline.period, 1480);
    assert.equal(inline.periodName, 'המאה ה-15');

    const list = parseEpisodeMetadata('---\ntags:\n- גמרא\n- תולדות\nperiod: -167\nperiodName: "המאה ה-2 לפני הספירה"\n---\nbody');
    assert.deepEqual(list.tags, ['גמרא', 'תולדות']);
    assert.equal(list.period, -167);
    assert.equal(list.periodName, 'המאה ה-2 לפני הספירה');
  });

  it('scans directory and filters outlier century period', async () => {
    const root = await mkdtemp(path.join(os.tmpdir(), 'kedma-meta-'));
    await mkdir(path.join(root, '2026', '08'), { recursive: true });
    await writeFile(
      path.join(root, '2026', '08', '78.md'),
      '---\ntitle: a\nperiod: 15\nperiodName: המאה ה-15\ntags: ["ירושלים"]\n---\n',
    );
    await writeFile(
      path.join(root, '2026', '08', '79.md'),
      '---\ntitle: b\nperiod: 1480\nperiodName: המאה ה-15\ntags: ["איטליה"]\n---\n',
    );
    const meta = await scanSiteMetadata(root);
    assert.equal(meta.nextNumber, 80);
    assert.deepEqual(meta.periods, [{ periodName: 'המאה ה-15', period: 1480 }]);
    assert.deepEqual(meta.tags, ['איטליה', 'ירושלים']);
  });
});

describe('markdown-preview', () => {
  it('renders kedma-media caption and YouTube iframe using site remark plugin', async () => {
    const html = await renderEpisodeMarkdown(
      '[![כתב יד](/images/episodes/2026/11/79/ms.jpg)](https://example.com)\n\n![סרטון](https://www.youtube.com/embed/dQw4w9WgXcQ)',
    );
    assert.match(html, /class="kedma-media"/);
    assert.match(html, /<sub>כתב יד<\/sub>/);
    assert.match(html, /<iframe[^>]*youtube\.com\/embed\/dQw4w9WgXcQ/);
    assert.match(html, /<sub>סרטון<\/sub>/);
  });
});
