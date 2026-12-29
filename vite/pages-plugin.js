import { resolve, sep } from 'node:path';
import { loadContent } from '../src/content/load.js';
import { listRoutes, routeFromPath } from '../src/pages/routes.js';
import { renderPage } from '../src/pages/render.js';
import { buildPageFiles, entryAssets } from '../src/pages/emit.js';

/** True for URLs under the base that could be a page (no file extension other than .html). */
function isPageUrl(pathname, base) {
  if (pathname !== base.replace(/\/$/, '') && !pathname.startsWith(base)) return false;
  if (pathname.includes('/@')) return false; // Vite internals: /@vite/client, /@fs/…
  const last = pathname.split('/').pop();
  const dot = last.lastIndexOf('.');
  return dot === -1 || last.slice(dot) === '.html';
}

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
      const reload = (file) => {
        if (file.startsWith(contentDir + sep)) server.ws.send({ type: 'full-reload' });
      };
      server.watcher.on('add', reload);
      server.watcher.on('unlink', reload);
      server.watcher.on('change', reload);
      server.middlewares.use(async (req, res, next) => {
        if (req.method !== 'GET' && req.method !== 'HEAD') return next();
        try {
          const { pathname } = new URL(req.url, 'http://localhost');
          if (!isPageUrl(pathname, base)) return next();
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
