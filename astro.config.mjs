import { defineConfig } from 'astro/config';
import tailwindcss from '@tailwindcss/vite';
import mdx from '@astrojs/mdx';
import icon from 'astro-icon';
import sitemap from '@astrojs/sitemap';
import cloudflare from '@astrojs/cloudflare';
import { readFileSync, readdirSync } from 'node:fs';

// @astrojs/sitemap emits bare <loc> entries. Give writing posts an accurate
// <lastmod> from their updatedDate, else pubDate (the freshness signal Google
// actually uses). Read at config eval (build, Node) straight from the markdown frontmatter.
const SITE = 'https://minkhantkyaw.com';
function writingLastmods() {
  const dir = 'src/content/writing';
  const map = {};
  let files = [];
  try { files = readdirSync(dir); } catch { return map; }
  for (const f of files) {
    if (!/\.mdx?$/.test(f)) continue;
    let src = '';
    try { src = readFileSync(`${dir}/${f}`, 'utf8'); } catch { continue; }
    if (/^draft:\s*true\b/m.test(src)) continue;
    const d = src.match(/^updatedDate:\s*(\S+)/m) ?? src.match(/^pubDate:\s*(\S+)/m);
    if (!d) continue;
    map[`${SITE}/writing/${f.replace(/\.mdx?$/, '')}/`] = new Date(d[1]).toISOString();
  }
  return map;
}
const writingLastmodByUrl = writingLastmods();

export default defineConfig({
  site: 'https://minkhantkyaw.com',
  base: '/',
  // Hybrid: every page is prerendered to static HTML by default. Only routes
  // that opt out with `export const prerender = false` (currently just
  // /api/chat) run on-demand in the Cloudflare Worker.
  output: 'static',
  adapter: cloudflare({
    // Surfaces wrangler bindings + .dev.vars as Astro.locals.runtime.* during
    // `astro dev`, matching the production Worker environment.
    platformProxy: { enabled: true },
  }),
  trailingSlash: 'ignore',
  // The site is dark only (Padauk Night): code blocks use one Shiki theme, inlined.
  markdown: {
    shikiConfig: { theme: 'github-dark-default' },
  },
  integrations: [
    mdx(),
    icon(),
    sitemap({
      serialize(item) {
        const lastmod = writingLastmodByUrl[item.url];
        if (lastmod) item.lastmod = lastmod;
        return item;
      },
    }),
  ],
  vite: {
    plugins: [tailwindcss()],
    server: {
      // Cloudflare's local KV (rate limiter, sessions) writes to .wrangler/state
      // on every request. Without this, the dev file-watcher reloads the page
      // mid-chat. No effect in production (real KV, no Vite watcher).
      watch: { ignored: ['**/.wrangler/**'] },
    },
  },
});
