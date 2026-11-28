import { Component, computed, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Router } from '@angular/router';
import { CatalogIndex } from '@garage/catalog/data-access-http';
import {
  normalize,
  performanceIndicators,
  search,
} from '@garage/catalog/domain';
import { VehicleGallery, SearchBox } from '@garage/catalog/ui';

@Component({
  imports: [VehicleGallery, SearchBox],
  templateUrl: './list-page.html',
  styleUrl: './list-page.css',
})
export class ListPage {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly params = toSignal(this.route.queryParamMap, {
    initialValue: this.route.snapshot.queryParamMap,
  });
  readonly index = this.route.snapshot.data['catalog'] as CatalogIndex;
  readonly coverBrand = this.index.brands.find((brand) => brand.cover);
  readonly kind = this.route.snapshot.data['kind'] as string;
  readonly q = computed(() => this.params().get('q') ?? '');
  readonly marca = computed(() => this.params().get('marca') ?? '');
  readonly classe = computed(() => this.params().get('classe') ?? '');
  readonly indicators = computed(() =>
    performanceIndicators.map((indicator) => {
      const raw = this.params().get(indicator.key)?.trim().replace(',', '.');
      const value = raw ? Number(raw) : NaN;
      return {
        ...indicator,
        minimum:
          value >= 0 && value <= 10 && Number.isInteger(value * 10)
            ? value
            : null,
      };
    }),
  );
  readonly classes = [...new Set(this.index.vehicles.map((v) => v.category))];
  readonly brands = computed(() =>
    this.index.brands.filter(
      (b) =>
        this.kind !== 'marcas' ||
        normalize(b.name).includes(normalize(this.q())),
    ),
  );
  readonly vehicles = computed(() =>
    search(
      this.index.vehicles,
      this.q(),
      this.marca(),
      this.classe(),
      this.kind === 'veiculos'
        ? this.indicators().flatMap(({ key, minimum }) =>
            minimum === null ? [] : [{ key, minimum }],
          )
        : [],
    ),
  );
  filter(event: SubmitEvent) {
    event.preventDefault();
    const values = new FormData(event.target as HTMLFormElement);
    const queryParams = Object.fromEntries(
      [...values].filter(([, value]) => value !== ''),
    );
    void this.router.navigate([], { relativeTo: this.route, queryParams });
  }
}
