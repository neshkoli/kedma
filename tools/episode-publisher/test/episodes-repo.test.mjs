import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, readFile, writeFile } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  listExistingEpisodes,
  loadExistingEpisode,
  parseEpisodeFile,
  parseEpisodeId,
} from '../lib/episodes-repo.mjs';
import { writeEpisodeFiles } from '../lib/write-files.mjs';
import { buildEpisodePaths } from '../lib/episode-paths.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = path.resolve(__dirname, '../../..');
const EPISODES_ROOT = path.join(REPO_ROOT, 'src/content/episodes');

describe('parseEpisodeFile', () => {
  it('parses inline array tags, quoted scalars, spotify, and preserves body newlines', () => {
    const raw = `---
title: פרק 79 • המאירי • האור מפרובנס
date: '2026-11-03'
slug: 2026/11/79.html
tags: ["ירושלים", "פרובנס"]
image: /images/episodes/2026/11/79/cover.jpeg
audioUrl: https://audio.kedma.xyz/episodes/2026/11/p79-hameiri.mp3
audioFile: p79-hameiri.mp3
duration: '00:42:23'
spotify: https://open.spotify.com/episode/6TjzPBJHGezI2oxH4tXXFR
period: 1300
periodName: שלהי המאה ה-13 ותחילת המאה ה-14
---

שורה ראשונה  
שורה שנייה
`;
    const parsed = parseEpisodeFile(raw);
    assert.equal(parsed.title, 'פרק 79 • המאירי • האור מפרובנס');
    assert.equal(parsed.date, '2026-11-03');
    assert.deepEqual(parsed.tags, ['ירושלים', 'פרובנס']);
    assert.equal(parsed.period, 1300);
    assert.equal(parsed.spotify, 'https://open.spotify.com/episode/6TjzPBJHGezI2oxH4tXXFR');
    assert.equal(parsed.body, 'שורה ראשונה  \nשורה שנייה\n');
  });

  it('parses multiline tags preserving trailing Hebrew apostrophe and negative periods', () => {
    const raw = `---
title: "פרק: בדיקה"
date: '2018-12-16'
slug: 2018/12/4.html
tags:
- הגניזה
- קמברידג'
- ג'רבה
image: /images/episodes/2018/12/4/c.jpg
audioUrl: https://audio.kedma.xyz/episodes/2018/12/4.mp3
audioFile: 4.mp3
duration: '00:30:00'
period: -167
periodName: 'המאה ה-2 לפני הספירה'
---

תוכן
`;
    const parsed = parseEpisodeFile(raw);
    assert.equal(parsed.title, 'פרק: בדיקה');
    assert.deepEqual(parsed.tags, ['הגניזה', "קמברידג'", "ג'רבה"]);
    assert.equal(parsed.period, -167);
    assert.equal(parsed.periodName, 'המאה ה-2 לפני הספירה');
    assert.equal(parsed.body, 'תוכן\n');
  });
});

describe('parseEpisodeId', () => {
  it('accepts numeric and legacy non-numeric ids', () => {
    assert.deepEqual(parseEpisodeId('2026/11/79'), {
      id: '2026/11/79',
      year: '2026',
      month: '11',
      number: '79',
    });
    assert.deepEqual(parseEpisodeId('2018/11/blog-post_29.md'), {
      id: '2018/11/blog-post_29',
      year: '2018',
      month: '11',
      number: 'blog-post_29',
    });
  });

  it('rejects path traversal and malformed ids', () => {
    assert.throws(() => parseEpisodeId('../79'));
    assert.throws(() => parseEpisodeId('2026/11/../79'));
    assert.throws(() => parseEpisodeId('2026/1/79'));
  });
});

describe('real repo episodes round-trip', () => {
  it('lists all episodes sorted newest first', async () => {
    const list = await listExistingEpisodes(EPISODES_ROOT);
    assert.ok(list.length >= 79, `expected >=79 episodes, got ${list.length}`);
    for (let i = 1; i < list.length; i += 1) {
      assert.ok(
        String(list[i - 1].date).localeCompare(String(list[i].date)) >= 0,
        `expected sorted descending dates: ${list[i - 1].date} >= ${list[i].date}`,
      );
    }
    assert.ok(list.some((ep) => ep.id === '2026/11/79'));
    assert.ok(list.some((ep) => ep.id === '2018/11/blog-post_29'));
    assert.ok(list.some((ep) => ep.id === '2018/11/episode-1'));
    const ep79 = list.find((ep) => ep.id === '2026/11/79');
    assert.equal(ep79?.image, '/images/episodes/2026/11/79/cover.jpeg');
    assert.equal(ep79?.duration, '00:42:23');
    assert.equal(ep79?.hasSpotify, true);
    assert.ok(Array.isArray(ep79?.tags));
  });

  it('loads numeric and legacy episodes with cover and body images', async () => {
    const ep79 = await loadExistingEpisode({ repoRoot: REPO_ROOT, id: '2026/11/79' });
    assert.equal(ep79.fields.title, 'פרק 79 • המאירי • האור מפרובנס');
    assert.equal(ep79.fields.r2Key, 'episodes/2026/11/p79-hameiri.mp3');
    assert.equal(ep79.existingCover?.filename, 'cover.jpeg');
    assert.ok(ep79.existingBodyImages.some((img) => img.filename === 'manuscript.jpg'));

    const ep78 = await loadExistingEpisode({ repoRoot: REPO_ROOT, id: '2026/08/78' });
    assert.equal(ep78.fields.tags.length, 6);
    assert.ok(ep78.fields.tags.includes('ירושלים'));

    const legacy = await loadExistingEpisode({ repoRoot: REPO_ROOT, id: '2018/11/blog-post_29' });
    assert.equal(legacy.fields.slug, '2018/11/blog-post_29.html');
    assert.ok(legacy.fields.tags.length > 0);
  });
});

describe('writeEpisodeFiles edit mode', () => {
  it('overwrites markdown keeping existingImage without requiring a new cover buffer', async () => {
    const repoRoot = await mkdtemp(path.join(os.tmpdir(), 'kedma-edit-'));
    const paths = buildEpisodePaths({ repoRoot, year: '2026', month: '11', number: '79' });
    const result = await writeEpisodeFiles({
      paths,
      overwrite: true,
      cover: null,
      fields: {
        title: 'פרק 79 • מעודכן',
        date: '2026-11-03',
        slug: paths.slug,
        tags: ['פרובנס'],
        audioUrl: paths.audioUrl,
        audioFile: 'p79.mp3',
        duration: '00:42:23',
        existingImage: '/images/episodes/2026/11/79/cover.jpeg',
        body: 'תוכן מעודכן\n',
      },
    });
    assert.equal(result.coverSrc, '/images/episodes/2026/11/79/cover.jpeg');
    assert.equal(result.written.length, 1);
    const md = await readFile(paths.mdPath, 'utf8');
    assert.match(md, /image: \/images\/episodes\/2026\/11\/79\/cover\.jpeg/);
    assert.match(md, /title: פרק 79 • מעודכן/);
  });
});
