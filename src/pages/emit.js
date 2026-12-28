import { listRoutes, routeFile, NOT_FOUND } from './routes.js';
import { renderPage } from './render.js';

/** Every HTML file the build writes: [{ fileName, source }]. */
export function buildPageFiles(content, opts) {
  return [...listRoutes(content), NOT_FOUND].map((route) => ({
    fileName: routeFile(route),
    source: renderPage(route, content, opts),
  }));
}

/** Script and stylesheet URLs for the built entry chunk. */
export function entryAssets(bundle, base) {
  const items = Object.values(bundle);
  const entry = items.find((item) => item.type === 'chunk' && item.isEntry);
  if (!entry) throw new Error('curiola-pages: no entry chunk in the bundle');
  const imported = entry.viteMetadata?.importedCss;
  const css = imported?.size
    ? [...imported]
    : items.filter((item) => item.type === 'asset' && item.fileName.endsWith('.css')).map((item) => item.fileName);
  return { scripts: [base + entry.fileName], styles: css.map((file) => base + file) };
}
