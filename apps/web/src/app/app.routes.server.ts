import { PrerenderFallback, RenderMode, ServerRoute } from '@angular/ssr';
import { editorialSnapshot, publicCatalog } from '@garage/catalog/domain';
const data = publicCatalog(editorialSnapshot);
export const serverRoutes: ServerRoute[] = [
  { path: '', renderMode: RenderMode.Prerender },
  ...(['marcas', 'veiculos'] as const).map((kind) => ({
    path: kind + '/:slug',
    renderMode: RenderMode.Prerender as const,
    fallback: PrerenderFallback.Server,
    getPrerenderParams: async () =>
      (kind === 'marcas' ? data.brands : data.vehicles).map(({ slug }) => ({
        slug,
      })),
  })),
  { path: '**', renderMode: RenderMode.Server },
];
