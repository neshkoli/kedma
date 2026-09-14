// @ts-check
import { defineConfig } from 'astro/config';
import { unified } from '@astrojs/markdown-remark';
import mdx from '@astrojs/mdx';
import sitemap from '@astrojs/sitemap';
import clerk from '@clerk/astro';
import { heIL } from '@clerk/localizations';
import tailwindcss from '@tailwindcss/vite';
import { remarkYoutubeEmbed } from './src/plugins/remark-youtube-embed.mjs';

const base = process.env.ASTRO_BASE ?? '/';
const site = process.env.ASTRO_SITE ?? 'https://www.kedma.xyz';

export default defineConfig({
  site,
  base,
  output: 'static',
  devToolbar: {
    enabled: false,
  },
  build: {
    format: 'file',
  },
  markdown: {
    processor: unified({
      remarkPlugins: [[remarkYoutubeEmbed, { base }]],
    }),
  },
  integrations: [
    clerk({ localization: heIL }),
    mdx(),
    sitemap({
      serialize(item) {
        const url = new URL(item.url);
        const path = url.pathname;

        if (path === '/' || path === '/index.html') {
          url.pathname = '/';
        } else if (!path.endsWith('.html')) {
          url.pathname = `${path.replace(/\/$/, '')}.html`;
        }

        item.url = url.href;
        return item;
      },
    }),
  ],
  vite: {
    plugins: [tailwindcss()],
  },
});
