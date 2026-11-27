import { Routes } from '@angular/router';
import { resolveCatalog } from '@garage/catalog/data-access-http';
import { DetailPage, ListPage } from '@garage/catalog/feature';
import { MissingPage } from './missing-page/missing-page';

export const appRoutes: Routes = [
  {
    path: '',
    pathMatch: 'full',
    component: ListPage,
    data: { kind: 'home' },
    resolve: { catalog: resolveCatalog },
    title: 'Garagem de Leonida | Refúgio Gamer',
  },
  ...['marcas', 'veiculos'].flatMap((kind) => [
    {
      path: kind,
      component: ListPage,
      data: { kind },
      resolve: { catalog: resolveCatalog },
      title:
        (kind === 'marcas' ? 'Marcas' : 'Veículos') + ' | Garagem de Leonida',
    },
    {
      path: kind + '/:slug',
      component: DetailPage,
      data: { kind },
      resolve: { catalog: resolveCatalog },
    },
  ]),
  { path: '**', component: MissingPage, title: 'Página não encontrada' },
];
