import { Component, inject } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { Catalog, base, modelName } from '@garage/shared/domain-catalog';
import { CatalogPanel, CatalogPhoto } from '@garage/web/ui-catalog';

@Component({
  imports: [CatalogPanel, CatalogPhoto],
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
  readonly comparisons =
    this.data?.comparisons.map((comparison) => ({
      comparison,
      vehicle: this.data!.vehicles.find((v) => v.id === comparison.vehicleId)!,
      model: this.data!.realModels.find(
        (m) => m.id === comparison.realModelId,
      )!,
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
