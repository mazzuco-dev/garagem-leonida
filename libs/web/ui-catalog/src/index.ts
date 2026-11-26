import { Component, input } from '@angular/core';
import { Asset, base } from '@garage/shared/domain-catalog';

@Component({
  selector: 'garage-search',
  template: ` <form class="search" role="search" [action]="base + '/veiculos'">
    <button aria-label="Buscar"><span class="magnifier"></span></button>
    <input
      type="search"
      aria-label="Buscar carro ou marca"
      name="q"
      placeholder="Buscar carro ou marca"
      [value]="term()"
    />
  </form>`,
})
export class SearchBox {
  readonly base = base;
  readonly term = input('');
}

@Component({
  selector: 'garage-photo',
  template: `
    @if (asset(); as a) {
      <img
        loading="lazy"
        decoding="async"
        [src]="a.path"
        [alt]="a.alt"
        (error)="hideImage($event)"
      />
    }
  `,
})
export class CatalogPhoto {
  readonly asset = input<Asset>();
  hideImage(event: Event) {
    (event.target as HTMLImageElement).hidden = true;
  }
}

@Component({
  selector: 'garage-panel',
  template:
    '<article class="panel"><h2>{{heading()}}</h2><ng-content/></article>',
})
export class CatalogPanel {
  readonly heading = input.required<string>();
}

export { VehicleGallery } from './vehicle-gallery';
export { ComparisonGallery } from './comparison-gallery';
