import { access, mkdir, writeFile } from 'node:fs/promises';
import { constants as fsConstants } from 'node:fs';
import path from 'node:path';
import { serializeEpisodeMarkdown } from './frontmatter.mjs';
import { episodeImageSrc } from './episode-paths.mjs';

async function pathExists(filePath) {
  try {
    await access(filePath, fsConstants.F_OK);
    return true;
  } catch {
    return false;
  }
}

/**
 * @param {{
 *   paths: { mdPath: string, imagesDir: string, publicImageBase: string },
 *   fields: {
 *     title: string,
 *     date: string,
 *     slug: string,
 *     tags?: string[],
 *     imageCaption?: string,
 *     audioUrl: string,
 *     audioFile: string,
 *     duration: string,
 *     spotify?: string,
 *     period?: number|string,
 *     periodName?: string,
 *     body: string,
 *     coverFileName?: string,
 *     existingImage?: string,
 *   },
 *   cover?: { buffer: Buffer, filename: string } | null,
 *   images?: Array<{ buffer: Buffer, filename: string }>,
 *   overwrite?: boolean,
 * }} options
 */
export async function writeEpisodeFiles(options) {
  const { paths, fields, cover = null, images = [], overwrite = false } = options;

  if (!overwrite && (await pathExists(paths.mdPath))) {
    throw new Error(`episode markdown already exists: ${paths.mdPath}`);
  }

  const written = [];
  let coverSrc = '';

  if (cover?.buffer) {
    await mkdir(paths.imagesDir, { recursive: true });
    const coverName = path.basename(fields.coverFileName || cover.filename);
    const coverDest = path.join(paths.imagesDir, coverName);
    await writeFile(coverDest, cover.buffer);
    written.push(coverDest);
    coverSrc = episodeImageSrc(paths.publicImageBase, coverName);
  } else if (fields.existingImage?.trim()) {
    coverSrc = fields.existingImage.trim();
  } else {
    throw new Error('cover image is required');
  }

  if (images.length > 0) {
    await mkdir(paths.imagesDir, { recursive: true });
  }
  for (const image of images) {
    const name = path.basename(image.filename);
    const dest = path.join(paths.imagesDir, name);
    await writeFile(dest, image.buffer);
    written.push(dest);
  }
  const markdown = serializeEpisodeMarkdown({
    title: fields.title,
    date: fields.date,
    slug: fields.slug,
    tags: fields.tags,
    image: coverSrc,
    imageCaption: fields.imageCaption,
    audioUrl: fields.audioUrl,
    audioFile: fields.audioFile,
    duration: fields.duration,
    spotify: fields.spotify,
    period: fields.period,
    periodName: fields.periodName,
    body: fields.body,
  });

  await mkdir(path.dirname(paths.mdPath), { recursive: true });
  await writeFile(paths.mdPath, markdown, 'utf8');
  written.push(paths.mdPath);

  return { written, coverSrc };
}
