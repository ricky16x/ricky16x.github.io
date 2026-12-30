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
  let hangar = '';
  return {
    name: 'static-pages',
    configResolved(config) {
      building = config.command === 'build';
      root = config.root;
      outDir = resolve(config.root, config.build.outDir);
    },
    generateBundle(_, bundle) {
      hangar = Object.keys(bundle).find((f) => /\/Hangar-.*\.js$/.test(f)) ?? '';
      if (!hangar) throw new Error('static-pages: the Hangar script has been renamed');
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
        // Each page starts early on what only it needs
        const early =
          route.page === 'hangar'
            ? `<link rel="modulepreload" crossorigin href="/${hangar}">`
            : '';
        writeFileSync(file, pages.renderPage(html, route).replace('</head>', `${early}</head>`));
      }
      // The home page asks for the weather as soon as it opens
      const weather = ['https://get.geojs.io', 'https://api.open-meteo.com'].map((host) => `<link rel="preconnect" crossorigin href="${host}">`).join('');
      writeFileSync(resolve(outDir, 'index.html'), html.replace('</head>', `${weather}</head>`));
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
