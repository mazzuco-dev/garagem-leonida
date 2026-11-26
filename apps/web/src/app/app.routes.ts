import { Component, inject, RESPONSE_INIT } from '@angular/core';
import { Routes } from '@angular/router';
import { resolveCatalog } from '@garage/web/data-access-catalog';
import { DetailPage, ListPage } from '@garage/web/feature-catalog';

@Component({
  template:
    '<section class="below"><h1>Página não encontrada</h1><a href="/garagem-de-leonida">Voltar à garagem</a></section>',
})
class MissingPage {
  constructor() {
    const response = inject(RESPONSE_INIT, { optional: true });
    if (response) response.status = 404;
  }
}
const garage = 'garagem-de-leonida';
export const appRoutes: Routes = [
  { path: '', pathMatch: 'full', redirectTo: garage + '/marcas/vapid' },
  {
    path: garage,
    component: ListPage,
    data: { kind: 'home' },
    resolve: { catalog: resolveCatalog },
    title: 'Garagem de Leonida | Refúgio Gamer',
  },
  ...['marcas', 'veiculos'].flatMap((kind) => [
    {
      path: garage + '/' + kind,
      component: ListPage,
      data: { kind },
      resolve: { catalog: resolveCatalog },
      title:
        (kind === 'marcas' ? 'Marcas' : 'Veículos') + ' | Garagem de Leonida',
    },
    {
      path: garage + '/' + kind + '/:slug',
      component: DetailPage,
      data: { kind },
      resolve: { catalog: resolveCatalog },
    },
  ]),
  { path: '**', component: MissingPage, title: 'Página não encontrada' },
];
