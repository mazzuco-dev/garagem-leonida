import { VehicleEvidence } from './vehicle-evidence';
import { Component, inject } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { Catalog, modelName, vehicleIndex } from '@garage/catalog/domain';
import {
  CatalogPanel,
  CatalogPhoto,
  ComparisonGallery,
  VehicleGallery,
} from '@garage/catalog/ui';

@Component({
  imports: [
    VehicleEvidence,
    CatalogPanel,
    CatalogPhoto,
    ComparisonGallery,
    VehicleGallery,
  ],
  templateUrl: './detail-page.html',
  styleUrl: './detail-page.css',
})
export class DetailPage {
  readonly route = inject(ActivatedRoute);
  readonly data = this.route.snapshot.data['catalog'] as Catalog | null;
  readonly brand = this.data?.brands[0];
  readonly vehiclePage = this.route.snapshot.data['kind'] === 'veiculos';
  readonly vehicle = this.data?.vehicles[0];
  readonly modelName = modelName;
  readonly url =
    '/' +
    this.route.snapshot.data['kind'] +
    '/' +
    this.route.snapshot.paramMap.get('slug');
  readonly gallery =
    this.data && !this.vehiclePage ? vehicleIndex(this.data) : [];
  readonly brandGallery = '/marcas/' + this.brand?.slug + '#veiculos';
  readonly cover = this.asset(
    (!this.vehiclePage && this.brand?.heroAssetId) || this.vehicle?.assetIds[0],
  );
  readonly pageSources = this.vehiclePage
    ? this.data?.sources
    : this.data?.sources.filter(
        (s) =>
          this.brand?.sourceIds?.includes(s.id) ||
          this.data?.appearances.some((a) => a.sourceIds.includes(s.id)) ||
          [this.brand?.heroAssetId, this.brand?.logoAssetId].some(
            (id) => this.asset(id)?.sourceId === s.id,
          ),
      );
  readonly comparisons =
    (this.vehiclePage ? this.data?.comparisons : [])?.map((comparison) => ({
      comparison,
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
