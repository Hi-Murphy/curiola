import { resolve } from 'node:path';
import { loadContent } from '../src/content/load.js';
import { listRoutes, routeFromPath } from '../src/pages/routes.js';
import { renderPage } from '../src/pages/render.js';
import { buildPageFiles, entryAssets } from '../src/pages/emit.js';

/** Serves route pages in dev and writes them as static files on build. */
export function curiolaPages({ contentDir = resolve('content'), entry = 'src/main.js' } = {}) {
  let base = '/';
  return {
    name: 'curiola-pages',
    configResolved(config) {
      base = config.base;
    },
    configureServer(server) {
      server.watcher.add(contentDir);
      server.watcher.on('change', (file) => {
        if (file.startsWith(contentDir)) server.ws.send({ type: 'full-reload' });
      });
      server.middlewares.use(async (req, res, next) => {
        if (req.method !== 'GET' && req.method !== 'HEAD') return next();
        try {
          const { pathname } = new URL(req.url, 'http://localhost');
          const content = loadContent(contentDir);
          const route = routeFromPath(pathname, listRoutes(content), base);
          if (!route) return next();
          const html = renderPage(route, content, { base, scripts: [`/${entry}`], styles: [] });
          res.setHeader('Content-Type', 'text/html; charset=utf-8');
          res.end(await server.transformIndexHtml(req.url, html));
        } catch (err) {
          next(err);
        }
      });
    },
    generateBundle(_options, bundle) {
      const content = loadContent(contentDir);
      const assets = entryAssets(bundle, base);
      for (const file of buildPageFiles(content, { base, ...assets })) {
        this.emitFile({ type: 'asset', fileName: file.fileName, source: file.source });
      }
    },
  };
}
