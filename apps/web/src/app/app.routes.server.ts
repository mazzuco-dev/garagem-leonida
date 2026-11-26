import { PrerenderFallback, RenderMode, ServerRoute } from '@angular/ssr';
import {
  editorialSnapshot,
  publicCatalog,
} from '@garage/shared/domain-catalog';
const data = publicCatalog(editorialSnapshot);
export const serverRoutes: ServerRoute[] = [
  { path: 'garagem-de-leonida', renderMode: RenderMode.Prerender },
  ...(['marcas', 'veiculos'] as const).map((kind) => ({
    path: 'garagem-de-leonida/' + kind + '/:slug',
    renderMode: RenderMode.Prerender as const,
    fallback: PrerenderFallback.Server,
    getPrerenderParams: async () =>
      (kind === 'marcas' ? data.brands : data.vehicles).map(({ slug }) => ({
        slug,
      })),
  })),
  { path: '**', renderMode: RenderMode.Server },
];
