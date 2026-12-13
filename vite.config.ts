import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { defineConfig, runnerImport, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

/** Writes one HTML file per page, so each address loads directly and has its own link preview. */
function staticPages(): Plugin {
  let root = '';
  let outDir = '';
  return {
    name: 'static-pages',
    apply: 'build',
    configResolved(config) {
      root = config.root;
      outDir = resolve(config.root, config.build.outDir);
    },
    async closeBundle() {
      const { module: pages } = await runnerImport<typeof import('./src/lib/pages')>(resolve(root, 'lib/pages.ts'));
      const html = readFileSync(resolve(outDir, 'index.html'), 'utf8');
      for (const route of pages.STATIC_ROUTES) {
        const file = resolve(outDir, `.${pages.buildUrl(route)}`, 'index.html');
        mkdirSync(dirname(file), { recursive: true });
        writeFileSync(file, pages.renderPage(html, route));
      }
      writeFileSync(resolve(outDir, 'sitemap.xml'), pages.renderSitemap());
    },
  };
}

export default defineConfig({
  root: 'src',
  base: '/',
  publicDir: '../public',
  plugins: [react(), tailwindcss(), staticPages()],
  build: {
    outDir: '../dist',
    emptyOutDir: true,
    assetsDir: 'assets',
  },
});
