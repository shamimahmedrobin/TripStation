import { defineConfig } from 'astro/config';

// Super-fast static MPA: no UI framework, minimal vanilla JS, compressed HTML.
export default defineConfig({
  site: 'https://tripstation.bd',
  compressHTML: true,
  build: { inlineStylesheets: 'auto' },
});
