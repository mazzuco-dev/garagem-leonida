import { Component, inject } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import {
  Catalog,
  base,
  modelName,
  vehicleIndex,
} from '@garage/shared/domain-catalog';
import {
  CatalogPanel,
  CatalogPhoto,
  VehicleGallery,
} from '@garage/web/ui-catalog';

@Component({
  imports: [CatalogPanel, CatalogPhoto, VehicleGallery],
  templateUrl: './detail.html',
})
export class DetailPage {
  readonly route = inject(ActivatedRoute);
  readonly data = this.route.snapshot.data['catalog'] as Catalog | null;
  readonly brand = this.data?.brands[0];
  readonly vehiclePage = this.route.snapshot.data['kind'] === 'veiculos';
  readonly vehicle = this.data?.vehicles[0];
  readonly base = base;
  readonly modelName = modelName;
  readonly url =
    base +
    '/' +
    this.route.snapshot.data['kind'] +
    '/' +
    this.route.snapshot.paramMap.get('slug');
  readonly gallery =
    this.data && !this.vehiclePage ? vehicleIndex(this.data) : [];
  readonly comparisons =
    (this.vehiclePage
      ? this.data?.comparisons
      : this.data?.comparisons.slice(0, 1)
    )?.map((comparison) => ({
      comparison,
      vehicle: this.data!.vehicles.find((v) => v.id === comparison.vehicleId)!,
      model: this.data!.realModels.find(
        (m) => m.id === comparison.realModelId,
      )!,
      photoGallery: this.data!.sources.find(
        (source) =>
          source.type === 'Galeria fotográfica' &&
          comparison.sourceIds.includes(source.id),
      ),
    })) ?? [];
  readonly labels: Record<string, string> = {
    analogue: 'Referência visual',
    possible: 'Possível inspiração',
    strong: 'Inspiração forte',
    official: 'Oficial',
  };
  asset(id: string | undefined) {
    return this.data?.assets.find((a) => a.id === id);
  }
}
