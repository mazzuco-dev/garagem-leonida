import {
  Component,
  computed,
  input,
  linkedSignal,
  signal,
} from '@angular/core';
import { base, type IndexItem } from '@garage/catalog/domain';

@Component({
  selector: 'garage-vehicle-gallery',
  templateUrl: './vehicle-gallery.html',
  styleUrl: './vehicle-gallery.css',
})
export class VehicleGallery {
  readonly base = base;
  readonly items = input.required<IndexItem[]>();
  readonly controls = input(true);
  readonly group = signal('all');
  readonly filtered = computed(() =>
    this.items().filter(
      (v) =>
        this.group() === 'all' || v.isVariant === (this.group() === 'variants'),
    ),
  );
  readonly page = linkedSignal(() => {
    this.filtered();
    return 0;
  });
  readonly pageSize = 18;
  readonly pages = computed(() =>
    Math.ceil(this.filtered().length / this.pageSize),
  );
  readonly visible = computed(() =>
    this.filtered().slice(
      this.page() * this.pageSize,
      (this.page() + 1) * this.pageSize,
    ),
  );
  move(step: number, grid: HTMLElement) {
    this.page.update((n) => Math.max(0, Math.min(this.pages() - 1, n + step)));
    grid.focus();
    grid.scrollIntoView({ block: 'start' });
  }
}
