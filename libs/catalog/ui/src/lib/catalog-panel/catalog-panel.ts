import { Component, input } from '@angular/core';

@Component({
  selector: 'garage-panel',
  styleUrl: './catalog-panel.css',
  templateUrl: './catalog-panel.html',
})
export class CatalogPanel {
  readonly heading = input.required<string>();
}
