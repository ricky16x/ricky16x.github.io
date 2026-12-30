import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { defineConfig, runnerImport, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

/** Writes one HTML file per page, so each address loads directly and has its own link preview. */
function staticPages(): Plugin {
  let building = false;
  let root = '';
  let outDir = '';
  return {
    name: 'static-pages',
    configResolved(config) {
      building = config.command === 'build';
      root = config.root;
      outDir = resolve(config.root, config.build.outDir);
    },
    // The dev server has no built files, so it renders the plain page when asked
    configureServer(server) {
      server.middlewares.use('/plain', async (_, res) => {
        const { module } = await runnerImport<typeof import('./src/lib/plain')>(resolve(root, 'lib/plain.ts'));
        res.setHeader('Content-Type', 'text/html; charset=utf-8');
        res.end(module.renderPlain());
      });
    },
    async closeBundle() {
      if (!building) return;
      const { module: pages } = await runnerImport<typeof import('./src/lib/pages')>(resolve(root, 'lib/pages.ts'));
      const html = readFileSync(resolve(outDir, 'index.html'), 'utf8');
      for (const route of pages.STATIC_ROUTES) {
        const file = resolve(outDir, `.${pages.buildUrl(route)}`, 'index.html');
        mkdirSync(dirname(file), { recursive: true });
        writeFileSync(file, pages.renderPage(html, route));
      }
      const { module: plain } = await runnerImport<typeof import('./src/lib/plain')>(resolve(root, 'lib/plain.ts'));
      const plainFile = resolve(outDir, `.${pages.PLAIN_URL}`, 'index.html');
      mkdirSync(dirname(plainFile), { recursive: true });
      writeFileSync(plainFile, plain.renderPlain());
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
