import { unified } from 'unified';
import remarkParse from 'remark-parse';
import remarkGfm from 'remark-gfm';
import remarkRehype from 'remark-rehype';
import rehypeRaw from 'rehype-raw';
import rehypeStringify from 'rehype-stringify';
import { remarkYoutubeEmbed } from '../../../src/plugins/remark-youtube-embed.mjs';

/**
 * Render episode Markdown using Kedma's actual remarkYoutubeEmbed plugin
 * so preview matches the built Astro episode page.
 * @param {string} markdown
 * @returns {Promise<string>}
 */
export async function renderEpisodeMarkdown(markdown) {
  const input = String(markdown ?? '').replace(/\r\n/g, '\n');
  const file = await unified()
    .use(remarkParse)
    .use(remarkGfm)
    .use(remarkYoutubeEmbed, { base: '/' })
    .use(remarkRehype, { allowDangerousHtml: true })
    .use(rehypeRaw)
    .use(rehypeStringify)
    .process(input);
  return String(file);
}
