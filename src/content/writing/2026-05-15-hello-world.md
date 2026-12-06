---
title: "How minkhantkyaw.com is built: static Astro, one Worker, no framework"
description: The architecture behind this site — prerendered Astro pages on Cloudflare Pages, a single Worker for the AI assistant, vanilla TypeScript instead of a client framework, and a Markdown copy of every page for AI agents.
pubDate: 2026-05-15
updatedDate: 2026-12-06
draft: false
tags: ["meta", "astro", "cloudflare", "performance"]
---

This was the first post on the site, and it was about the site itself. The site was redesigned in November 2026, so I've rewritten the post to describe what actually runs today.

## The goal

The site started as one hand-edited `index.html`. I rebuilt it so that adding a project, a job, or a post is a one-file change that can't silently break the build, and so that nothing needs a server to babysit. Two rules came out of that: **content is plain files**, and **work happens at build time, not in the visitor's browser**.

## Content as files

Every page is generated from `src/content`. Astro content collections load three folders — `experience`, `projects` and `writing` — and validate each file's frontmatter against a Zod schema, so a typo or a missing field fails the build instead of shipping a broken page. The résumé, the tech stack and the project groupings are small TypeScript data modules.

A post is one Markdown file:

```markdown
---
title: Hello, world
description: Used for the page meta and the listing.
pubDate: 2026-05-15
tags: ["meta"]
---
```

`draft: true` keeps a post out of the build. Posts can be written in Burmese: `lang: my` sets the page language, and the build produces an English Markdown version with a language model. Translations are cached in a committed file keyed by a hash of the source, so a deploy only re-translates posts that changed.

## Static pages, one Worker

The site builds with `output: 'static'`: every page is prerendered HTML served from Cloudflare's CDN. The only server code is `/api/chat`, the one route that opts out with `prerender = false` and runs as a Pages Function.

Pushing to `main` runs a GitHub Actions workflow: `bun install --frozen-lockfile`, then `bun run build` (`astro check && astro build`, so a type error fails the deploy), then `wrangler pages deploy`. The whole deploy takes about 40 seconds.

## No client framework

There's no React or Vue on the page. Interactivity is vanilla TypeScript, and Astro's `ClientRouter` handles navigation with view transitions. The nav and the Ask sheet use `transition:persist`, so they survive page changes instead of re-rendering.

Shipping so little JavaScript leaves room for details:

- an owl mark that folds into an "M" when you press it, follows the pointer with its eyes, and on the home page doubles as a slingshot you can launch at the "Open to work" sticker;
- a Bagan skyline in the footer, with temples, toddy palms and a bullock cart, that changes with the season, next to a live Myanmar clock;
- a hot-air balloon that carries you back to the top;
- interactive demos of real projects in the home page's work slider: a face check-in, a coworking booking and a CoBudget split.

Animations respect `prefers-reduced-motion`, and the owl and the Ask sheet work from the keyboard too.

## Design: Padauk Night

The site is dark only: the gold of the padauk flower against a monsoon-indigo dusk. The palette was designed as tokens on a Doop canvas and lives as CSS custom properties in a Tailwind v4 `@theme`. Text is set in Geist and Geist Mono, with Pyidaungsu and Myittar for Burmese. Every font is self-hosted, so there's no Google Fonts request. Project covers are designed on the same canvas and exported as WebP.

At build time, `sharp` measures each image and computes a tiny ThumbHash placeholder that is inlined into the HTML. The image box is reserved at its real aspect ratio and the placeholder paints first, so nothing shifts as images load.

## The AI assistant

"Ask Min" answers questions about my work: a side sheet on desktop, a draggable bottom sheet on phones. The endpoint builds a knowledge base from the same content files as the site, sends the conversation to a model through an OpenAI-compatible API, and streams the reply back. It waits for the first token before answering `200`, so a provider failure shows up as an error instead of an empty bubble. Links in an answer become source pills.

Requests are rate-limited per IP with a Cloudflare KV counter that expires within an hour. Conversations are not stored on the server: the transcript lives in your browser's session storage, which is cleared when you close the tab. The [privacy notice](/privacy/) has the details.

## Readable by AI agents

Every page has a Markdown version: posts at `/writing/<slug>.md`, case studies at `/projects/<slug>.md`, and the résumé at `/resume.md`. Each one names the HTML page as its canonical URL, so search engines index the page rather than the copy. [`/llms.txt`](/llms.txt) indexes them all, and `/llms-full.txt` puts everything in one file. Posts also have a "Copy page" button and "Open in …" links for AI assistants.

## The résumé

The [résumé](/resume/) is a page on the site and a PDF built from the same data. One function measures the rendered page and picks the most vertical spacing that still fits on one A4 page. The web page and the headless-Chrome PDF script both call it, so the screen and the PDF can't disagree.

## What I took away

Push work to build time, keep content as plain files, and derive every surface from that one source: the pages, the RSS feed, the Markdown copies and the chat's knowledge base. The site is cheap to host and fast without tuning, and adding to it is still a one-file change.
