import { NgTemplateOutlet } from '@angular/common';
import { Component, computed, input, signal } from '@angular/core';
import type { Catalog, Measurement } from '@garage/catalog/domain';
import { CatalogPanel } from '@garage/catalog/ui';

@Component({
  selector: 'garage-vehicle-evidence',
  imports: [CatalogPanel, NgTemplateOutlet],
  templateUrl: './vehicle-evidence.html',
  styleUrl: './vehicle-evidence.css',
})
export class VehicleEvidence {
  readonly data = input.required<Catalog>();
  readonly selection = signal('');
  readonly revealed = signal(false);
  readonly hasHiddenLocations = computed(
    () =>
      !!(
        this.data().vehicles[0]?.lore.hasSpoiler &&
        this.data().mapSurveys?.length
      ) ||
      !!this.data().acquisitions?.some((a) => a.hasSpoiler && a.observedAtId),
  );
  readonly layers = computed(() => {
    const layers = [];
    const counts = new Map<string, number>();
    for (const row of this.data().acquisitions ?? []) {
      if (row.observedAtId && (!row.hasSpoiler || this.revealed()))
        counts.set(row.observedAtId, (counts.get(row.observedAtId) ?? 0) + 1);
    }
    if (counts.size)
      layers.push({
        id: 'reports',
        kind: 'reports',
        label: 'Avistamentos',
        counts,
        sourceIds: [] as string[],
      });
    if (!this.data().vehicles[0]?.lore.hasSpoiler || this.revealed()) {
      for (const s of this.data().mapSurveys ?? []) {
        layers.push({
          id: s.id,
          label:
            s.kind === 'photos'
              ? 'Avistamentos com imagem'
              : s.kind === 'parking'
                ? 'Estacionamento'
                : 'Mapa comunitário',
          kind: s.kind,
          counts: new Map(s.cells.map((cell) => [cell.locationId, cell.count])),
          sourceIds: s.sourceIds,
        });
      }
    }
    const order = ['reports', 'photos', 'community', 'parking'];
    return layers.sort((a, b) => order.indexOf(a.kind) - order.indexOf(b.kind));
  });
  readonly layer = computed(
    () =>
      this.layers().find((l) => l.id === this.selection()) ??
      this.layers().at(0),
  );
  readonly points = computed(() => {
    const counts = this.layer()?.counts ?? new Map<string, number>();
    return (this.data().mapLocations ?? [])
      .filter((loc) => counts.has(loc.id))
      .map((loc) => {
        const count = counts.get(loc.id)!;
        return {
          ...loc,
          count,
          size: Math.min(10.2, 5.5 + Math.log2(count) * 1.2),
          hue: Math.max(1, 48 - Math.log2(count) * 10),
        };
      })
      .sort((a, b) => b.count - a.count);
  });
  readonly measurementGroups = computed(() => {
    const groups = new Map<string, Measurement[]>();
    for (const row of this.data().measurements ?? []) {
      const key = JSON.stringify([
        row.origin,
        row.setup,
        row.testedAt,
        row.sourceIds,
      ]);
      const group = groups.get(key);
      if (group) group.push(row);
      else groups.set(key, [row]);
    }
    return Array.from(groups.values());
  });
  readonly sources = computed(
    () => new Map(this.data().sources.map((s) => [s.id, s])),
  );
  readonly number = new Intl.NumberFormat('pt-BR', {
    maximumFractionDigits: 3,
  });
}
