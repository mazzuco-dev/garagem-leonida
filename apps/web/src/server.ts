import {
  AngularNodeAppEngine,
  createNodeRequestHandler,
  isMainModule,
  writeResponseToNodeResponse,
} from '@angular/ssr/node';
import express from 'express';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { editorialSnapshot, publicCatalog } from '@garage/catalog/domain';

const app = express();
const publicOrigin = new URL(
  process.env['SITE_URL'] || 'http://localhost:4000',
);
const angular = new AngularNodeAppEngine({
  allowedHosts: [publicOrigin.hostname, 'localhost', '127.0.0.1'],
});
const api = process.env['API_ORIGIN'] || 'http://localhost:3000/api';
const legacyPrefix = '/garagem-de-leonida';
app.get(
  /^\/garagem-de-leonida(?:\/(?:marcas|veiculos)(?:\/[a-z0-9-]+)?)?\/?$/,
  (req, res) => {
    const path = req.path.slice(legacyPrefix.length) || '/';
    const query = req.originalUrl.slice(req.path.length);
    res.redirect(308, path + query);
  },
);
app.get('/api/*', async (req, res, next) => {
  try {
    const upstream = await fetch(api + req.originalUrl.slice(4), {
      signal: AbortSignal.timeout(10000),
    });
    res
      .status(upstream.status)
      .type('application/json')
      .send(await upstream.text());
  } catch (err) {
    next(err);
  }
});
app.get('/sitemap.xml', (_req, res) => {
  const data = publicCatalog(editorialSnapshot);
  const paths = [
    '/',
    '/marcas',
    '/veiculos',
    ...data.brands.map((b) => '/marcas/' + b.slug),
    ...data.vehicles.map((v) => '/veiculos/' + v.slug),
  ];
  res
    .type('xml')
    .send(
      '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">' +
        paths
          .map((p) => '<url><loc>' + publicOrigin.origin + p + '</loc></url>')
          .join('') +
        '</urlset>',
    );
});
app.use(
  express.static(
    resolve(dirname(fileURLToPath(import.meta.url)), '../browser'),
    { index: false, redirect: false },
  ),
);
app.use((req, res, next) => {
  angular
    .handle(req)
    .then((response) =>
      response ? writeResponseToNodeResponse(response, res) : next(),
    )
    .catch(next);
});
if (isMainModule(import.meta.url)) {
  app.listen(Number(process.env['PORT'] || 4000), '0.0.0.0');
}
export const reqHandler = createNodeRequestHandler(app);
