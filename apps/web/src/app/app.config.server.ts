import { mergeApplicationConfig, REQUEST, inject } from '@angular/core';
import { provideServerRendering, withRoutes } from '@angular/ssr';
import { LOAD_CATALOG, loadFromApi } from '@garage/web/data-access-catalog';
import {
  publicCatalog,
  editorialSnapshot,
  vehicleIndex,
  details,
} from '@garage/shared/domain-catalog';
import { appConfig } from './app.config';
import { serverRoutes } from './app.routes.server';

export const config = mergeApplicationConfig(appConfig, {
  providers: [
    provideServerRendering(withRoutes(serverRoutes)),
    {
      provide: LOAD_CATALOG,
      useFactory: () => {
        const request = inject(REQUEST);
        return async (path: string) => {
          if (request)
            return loadFromApi(
              process.env['API_ORIGIN'] ?? 'http://localhost:3000/api',
              path,
            );
          const data = publicCatalog(editorialSnapshot);
          const [kind, slug] = path.split('/');
          return path === 'index'
            ? { brands: data.brands, vehicles: vehicleIndex(data) }
            : details(data, kind, slug);
        };
      },
    },
  ],
});
