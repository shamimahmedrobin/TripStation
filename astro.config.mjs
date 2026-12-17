import { defineConfig } from 'astro/config';

// Super-fast static MPA: no UI framework, minimal vanilla JS, compressed HTML.
// BASE_PATH=/TripStation for GitHub Pages; unset (root) for tripstation.bd / Vercel.
export default defineConfig({
  site: process.env.SITE_URL || 'https://tripstation.bd',
  base: process.env.BASE_PATH ? process.env.BASE_PATH.replace(/\/?$/, '/') : '/',
  compressHTML: true,
  build: { inlineStylesheets: 'auto' },
});
