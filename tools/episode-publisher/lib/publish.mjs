import path from 'node:path';
import { access } from 'node:fs/promises';
import { constants as fsConstants } from 'node:fs';
import { buildEpisodePaths, episodeImageSrc } from './episode-paths.mjs';
import { serializeEpisodeMarkdown } from './frontmatter.mjs';
import { writeEpisodeFiles } from './write-files.mjs';
import { uploadAudio, r2Config } from './r2.mjs';
import { runSiteBuild } from './build.mjs';
import { gitPublish, getGitStatus } from './git.mjs';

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
 *   repoRoot: string,
 *   env: NodeJS.ProcessEnv,
 *   year: string|number,
 *   month: string|number,
 *   number: string|number,
 *   title: string,
 *   date: string,
 *   tags?: string[],
 *   imageCaption?: string,
 *   spotify?: string,
 *   period?: number|string,
 *   periodName?: string,
 *   duration: string,
 *   body: string,
 *   slug?: string,
 *   r2Key?: string,
 *   audioUrl?: string,
 *   audioFile?: string,
 *   coverFilename?: string,
 *   existingImage?: string,
 *   mode?: 'new' | 'edit',
 *   commitMessage?: string,
 *   audio?: { path: string, filename: string, contentType?: string } | null,
 *   cover?: { buffer: Buffer, filename: string } | null,
 *   images?: Array<{ buffer: Buffer, filename: string }>,
 *   skipR2Upload?: boolean,
 *   runBuild?: boolean,
 *   overwrite?: boolean,
 *   dryRun?: boolean,
 *   siteBaseUrl?: string,
 *   onEvent?: (event: { step: string, status: string, message: string, detail?: string }) => void,
 * }} input
 */
export async function publishEpisode(input) {
  /** @type {string[]} */
  const completedSteps = [];
  const mode = input.mode === 'edit' ? 'edit' : 'new';
  const overwrite = Boolean(input.overwrite || mode === 'edit');
  const dryRun = Boolean(input.dryRun ?? input.env.PUBLISH_DRY_RUN === '1');
  const shouldBuild = input.runBuild !== false;
  const { publicBaseUrl } = r2Config(input.env);
  const siteBaseUrl = (input.siteBaseUrl || 'https://www.kedma.xyz').replace(/\/$/, '');
  const emit = input.onEvent || (() => {});

  const effectiveAudioFilename = input.audioFile || input.audio?.filename || `${input.number}.mp3`;
  const audioExt = path.extname(effectiveAudioFilename || input.audio?.path || '') || '.mp3';

  const paths = buildEpisodePaths({
    repoRoot: input.repoRoot,
    year: input.year,
    month: input.month,
    number: input.number,
    audioExt,
    audioFilename: effectiveAudioFilename,
    r2Key: input.r2Key,
    slug: input.slug,
    audioUrl: input.audioUrl,
    publicBaseUrl,
  });

  const hasNewCover = Boolean(input.cover?.buffer);
  const finalCoverName = hasNewCover ? path.basename(input.coverFilename || input.cover.filename) : '';
  const coverSrc = hasNewCover
    ? episodeImageSrc(paths.publicImageBase, finalCoverName)
    : String(input.existingImage || '').trim();
  const periodRaw = input.period;
  const period =
    periodRaw === '' || periodRaw === undefined || periodRaw === null
      ? undefined
      : Number(periodRaw);

  try {
    // 1. Validate
    emit({ step: 'validate', status: 'start', message: 'מאמת שדות וקבצים...' });
    if (!overwrite && (await pathExists(paths.mdPath))) {
      throw new Error(`הפרק כבר קיים ב-${paths.relMd}. סמן "דרוס פרק קיים" כדי להמשיך.`);
    }
    if (!coverSrc) {
      throw new Error('חסרה תמונה ראשית (Cover). העלה תמונה לפני פרסום.');
    }
    if (!dryRun && !input.skipR2Upload && !input.audio?.path) {
      throw new Error('חסר קובץ אודיו להעלאה ל-R2');
    }
    // Validate frontmatter serialization upfront
    serializeEpisodeMarkdown({
      title: input.title,
      date: input.date,
      slug: paths.slug,
      tags: input.tags || [],
      image: coverSrc,
      imageCaption: input.imageCaption,
      audioUrl: paths.audioUrl,
      audioFile: effectiveAudioFilename,
      duration: input.duration,
      spotify: input.spotify,
      period,
      periodName: input.periodName,
      body: input.body,
    });
    completedSteps.push('validate');
    emit({ step: 'validate', status: 'done', message: 'האימות עבר בהצלחה' });

    // 2. Upload audio to R2
    if (dryRun) {
      emit({
        step: 'r2',
        status: 'skip',
        message: `Dry Run: דילוג על העלאה ל-R2 (${paths.r2Key})`,
      });
      completedSteps.push('r2-skipped');
    } else if (input.skipR2Upload) {
      emit({
        step: 'r2',
        status: 'skip',
        message: `האודיו כבר קיים ב-R2 (${paths.r2Key})`,
      });
      completedSteps.push('r2-reused');
    } else {
      emit({ step: 'r2', status: 'start', message: `מעלה אודיו ל-R2: ${paths.r2Key}` });
      await uploadAudio({
        env: input.env,
        key: paths.r2Key,
        filePath: /** @type {any} */ (input.audio).path,
        contentType: input.audio?.contentType || 'audio/mpeg',
        dryRun: false,
        onProgress: ({ message }) => emit({ step: 'r2', status: 'progress', message }),
      });
      completedSteps.push('r2');
      emit({ step: 'r2', status: 'done', message: `האודיו הועלה ל-${paths.audioUrl}` });
    }

    // 3. Write Markdown + images into repo
    /** @type {string[]} */
    let written = [];
    if (dryRun) {
      const planned = [
        paths.mdPath,
        ...(hasNewCover ? [path.join(paths.imagesDir, finalCoverName)] : []),
        ...(input.images || []).map((img) => path.join(paths.imagesDir, path.basename(img.filename))),
      ];
      written = planned;
      completedSteps.push('write-files-skipped');
      emit({
        step: 'write-files',
        status: 'skip',
        message: `Dry Run: תוכננו ${planned.length} קבצים לכתיבה (לא נכתבו)`,
        detail: planned.map((p) => path.relative(input.repoRoot, p)).join('\n'),
      });
    } else {
      emit({ step: 'write-files', status: 'start', message: `כותב קבצים לפרויקט (${paths.relMd})...` });
      const res = await writeEpisodeFiles({
        paths,
        overwrite,
        cover: hasNewCover ? input.cover : null,
        images: input.images || [],
        fields: {
          title: input.title,
          date: input.date,
          slug: paths.slug,
          tags: input.tags || [],
          imageCaption: input.imageCaption,
          audioUrl: paths.audioUrl,
          audioFile: effectiveAudioFilename,
          duration: input.duration,
          spotify: input.spotify,
          period,
          periodName: input.periodName,
          body: input.body,
          coverFileName: finalCoverName || undefined,
          existingImage: hasNewCover ? undefined : coverSrc,
        },
      });
      written = res.written;
      completedSteps.push('write-files');
      emit({
        step: 'write-files',
        status: 'done',
        message: `נכתבו ${written.length} קבצים לפרויקט`,
        detail: written.map((p) => path.relative(input.repoRoot, p)).join('\n'),
      });
    }

    // 4. Local site build (search-index.json + astro build)
    if (dryRun || !shouldBuild) {
      completedSteps.push('build-skipped');
      emit({
        step: 'build',
        status: 'skip',
        message: dryRun ? 'Dry Run: דילוג על בניית האתר' : 'דילוג על בניית האתר',
      });
    } else {
      emit({ step: 'build', status: 'start', message: 'מריץ בניית אתר מקומית (npm run build)...' });
      const buildRes = await runSiteBuild({
        repoRoot: input.repoRoot,
        onLog: (chunk) => emit({ step: 'build', status: 'progress', message: 'בונה את האתר...', detail: chunk }),
      });
      completedSteps.push('build');
      emit({
        step: 'build',
        status: 'done',
        message: `הבנייה הסתיימה בהצלחה (${(buildRes.durationMs / 1000).toFixed(1)} שניות)`,
      });
    }

    // 5. Git commit + push
    const defaultVerb = mode === 'edit' ? 'Update' : 'Add';
    const commitMessage = input.commitMessage?.trim() || `${defaultVerb} episode ${paths.number}: ${input.title}`;
    let gitResult;
    if (dryRun) {
      gitResult = { committed: false, pushed: false, dryRun: true, stagedPaths: [paths.relMd, paths.relImagesDir] };
      completedSteps.push('git-skipped');
      emit({ step: 'git', status: 'skip', message: `Dry Run: דילוג על git commit & push ("${commitMessage}")` });
    } else {
      emit({ step: 'git', status: 'start', message: 'מבצע git commit ו-push ל-main...' });
      gitResult = await gitPublish({
        repoRoot: input.repoRoot,
        paths: [paths.relMd, paths.relImagesDir],
        optionalPaths: ['public/search-index.json'],
        message: commitMessage,
        dryRun: false,
      });
      completedSteps.push('git-push');
      emit({
        step: 'git',
        status: 'done',
        message: `נדחף בהצלחה ל-main (${gitResult.commitHash || 'ok'})`,
        detail: gitResult.stagedPaths?.join('\n') || '',
      });
    }

    const gitStatus = await getGitStatus(input.repoRoot).catch(() => ({ repoWebUrl: '' }));
    const actionsUrl = gitStatus.repoWebUrl
      ? `${gitStatus.repoWebUrl}/actions/workflows/deploy.yml`
      : '';

    return {
      ok: true,
      dryRun,
      completedSteps,
      paths,
      coverSrc,
      written,
      git: gitResult,
      sitePath: `/${paths.slug}`,
      siteUrl: `${siteBaseUrl}/${paths.slug}`,
      audioUrl: paths.audioUrl,
      actionsUrl,
    };
  } catch (err) {
    const error = err instanceof Error ? err : new Error(String(err));
    /** @type {any} */ (error).completedSteps = completedSteps;
    /** @type {any} */ (error).paths = paths;
    throw error;
  }
}
