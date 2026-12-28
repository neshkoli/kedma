import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, mkdir, writeFile } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import {
  buildEpisodePaths,
  episodeImageSrc,
  findNextEpisodeNumber,
  sanitizeAudioKeyName,
  suggestDefaults,
} from '../lib/episode-paths.mjs';

describe('suggestDefaults', () => {
  it('formats year month and ISO date from a fixed day', () => {
    const d = new Date(2026, 7, 11); // Aug 11, 2026 local
    assert.deepEqual(suggestDefaults(d), {
      year: '2026',
      month: '08',
      date: '2026-08-11',
    });
  });
});

describe('findNextEpisodeNumber', () => {
  it('returns 1 for empty tree', async () => {
    const root = await mkdtemp(path.join(os.tmpdir(), 'kedma-ep-'));
    assert.equal(await findNextEpisodeNumber(root), 1);
  });

  it('returns max numeric basename + 1', async () => {
    const root = await mkdtemp(path.join(os.tmpdir(), 'kedma-ep-'));
    await mkdir(path.join(root, '2026', '05'), { recursive: true });
    await writeFile(path.join(root, '2026', '05', '77.md'), '---\ntitle: x\n---\n');
    await mkdir(path.join(root, '2025', '12'), { recursive: true });
    await writeFile(path.join(root, '2025', '12', '75.md'), '---\ntitle: y\n---\n');
    assert.equal(await findNextEpisodeNumber(root), 78);
  });
});

describe('sanitizeAudioKeyName', () => {
  it('collapses spaces and strips unsafe URL chars', () => {
    assert.equal(sanitizeAudioKeyName('p79 - hameiri?.mp3', '79'), 'p79-hameiri.mp3');
    assert.equal(sanitizeAudioKeyName('dir/sub/my audio #1.mp3', '80'), 'my-audio-1.mp3');
    assert.equal(sanitizeAudioKeyName('   ', '80'), '80.mp3');
  });
});

describe('buildEpisodePaths', () => {
  it('builds md, image, slug, and R2 paths', () => {
    const paths = buildEpisodePaths({
      repoRoot: '/repo',
      year: 2026,
      month: 8,
      number: 78,
      audioExt: 'mp3',
    });
    assert.equal(paths.slug, '2026/08/78.html');
    assert.equal(paths.r2Key, 'episodes/2026/08/78.mp3');
    assert.equal(paths.audioUrl, 'https://audio.kedma.xyz/episodes/2026/08/78.mp3');
    assert.equal(paths.publicImageBase, '/images/episodes/2026/08/78');
    assert.equal(paths.mdPath, path.join('/repo', 'src/content/episodes/2026/08/78.md'));
    assert.equal(paths.imagesDir, path.join('/repo', 'public/images/episodes/2026/08/78'));
  });

  it('defaults r2Key from audioFilename when provided', () => {
    const paths = buildEpisodePaths({
      repoRoot: '/repo',
      year: 2026,
      month: 11,
      number: 79,
      audioFilename: 'p79 hameiri.mp3',
    });
    assert.equal(paths.r2Key, 'episodes/2026/11/p79-hameiri.mp3');
    assert.equal(paths.audioUrl, 'https://audio.kedma.xyz/episodes/2026/11/p79-hameiri.mp3');
  });

  it('respects explicit slug, r2Key, and audioUrl overrides', () => {
    const paths = buildEpisodePaths({
      repoRoot: '/repo',
      year: 2026,
      month: 11,
      number: 79,
      slug: '/custom/79.html',
      r2Key: '/custom/audio.mp3',
      audioUrl: 'https://cdn.example.com/audio.mp3',
    });
    assert.equal(paths.slug, 'custom/79.html');
    assert.equal(paths.r2Key, 'custom/audio.mp3');
    assert.equal(paths.audioUrl, 'https://cdn.example.com/audio.mp3');
  });
});

describe('episodeImageSrc', () => {
  it('joins base and basename', () => {
    assert.equal(
      episodeImageSrc('/images/episodes/2026/08/78', 'cover.png'),
      '/images/episodes/2026/08/78/cover.png',
    );
  });
});
