import { Component, input } from '@angular/core';
import type { Asset } from '@garage/catalog/domain';

@Component({
  selector: 'garage-photo',
  styleUrl: './catalog-photo.css',
  templateUrl: './catalog-photo.html',
})
export class CatalogPhoto {
  readonly asset = input<Asset>();
  hideImage(event: Event) {
    (event.target as HTMLImageElement).hidden = true;
  }
}
