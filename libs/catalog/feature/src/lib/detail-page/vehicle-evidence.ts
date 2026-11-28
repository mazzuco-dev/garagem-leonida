import { NgTemplateOutlet } from '@angular/common';
import {
  afterNextRender,
  Component,
  computed,
  inject,
  Injector,
  input,
  signal,
} from '@angular/core';
import type { Catalog, Measurement } from '@garage/catalog/domain';
import { CatalogPanel } from '@garage/catalog/ui';

const mapLegend: ReadonlyArray<{
  kind: string;
  label: string;
  singular: string;
  plural: string;
}> = [
  {
    kind: 'reports',
    label: 'Avistamentos',
    singular: 'aparição',
    plural: 'aparições',
  },
  {
    kind: 'photos',
    label: 'Avistamentos com imagem',
    singular: 'registro com imagem',
    plural: 'registros com imagem',
  },
  {
    kind: 'community',
    label: 'Mapa comunitário',
    singular: 'local comunitário',
    plural: 'locais comunitários',
  },
  {
    kind: 'parking',
    label: 'Estacionamento',
    singular: 'posição de estacionamento',
    plural: 'posições de estacionamento',
  },
];

@Component({
  selector: 'garage-vehicle-evidence',
  imports: [CatalogPanel, NgTemplateOutlet],
  templateUrl: './vehicle-evidence.html',
  styleUrl: './vehicle-evidence.css',
})
export class VehicleEvidence {
  readonly data = input.required<Catalog>();
  readonly revealed = signal(false);
  readonly zoom = signal(100);
  readonly maxZoom = 400;
  private readonly injector = inject(Injector);
  protected drag: { x: number; y: number; left: number; top: number } | null =
    null;

  protected setZoom(percent: number, viewport: HTMLElement) {
    const centerX =
      (viewport.scrollLeft + viewport.clientWidth / 2) / viewport.scrollWidth;
    const centerY =
      (viewport.scrollTop + viewport.clientHeight / 2) / viewport.scrollHeight;
    this.zoom.set(percent);
    afterNextRender(
      () => {
        viewport.scrollTo(
          centerX * viewport.scrollWidth - viewport.clientWidth / 2,
          centerY * viewport.scrollHeight - viewport.clientHeight / 2,
        );
      },
      { injector: this.injector },
    );
  }

  protected beginPan(event: PointerEvent, viewport: HTMLElement) {
    if (
      this.zoom() === 100 ||
      event.pointerType !== 'mouse' ||
      event.button !== 0
    )
      return;
    viewport.setPointerCapture(event.pointerId);
    this.drag = {
      x: event.clientX,
      y: event.clientY,
      left: viewport.scrollLeft,
      top: viewport.scrollTop,
    };
  }

  protected pan(event: PointerEvent, viewport: HTMLElement) {
    if (this.drag && viewport.hasPointerCapture(event.pointerId)) {
      viewport.scrollTo(
        this.drag.left + this.drag.x - event.clientX,
        this.drag.top + this.drag.y - event.clientY,
      );
    }
  }
  readonly hasHiddenLocations = computed(
    () =>
      !!(
        this.data().vehicles[0]?.lore.hasSpoiler &&
        this.data().mapSurveys?.length
      ) ||
      !!this.data().acquisitions?.some((a) => a.hasSpoiler && a.observedAtId),
  );
  readonly mapGroups = computed(() => {
    const groups = mapLegend.map((entry) => ({
      ...entry,
      counts: new Map<string, number>(),
      sourceIds: new Set<string>(),
    }));
    const byKind = new Map(groups.map((group) => [group.kind, group]));
    const reports = byKind.get('reports')!.counts;
    for (const row of this.data().acquisitions ?? []) {
      if (row.observedAtId && (!row.hasSpoiler || this.revealed())) {
        reports.set(row.observedAtId, (reports.get(row.observedAtId) ?? 0) + 1);
      }
    }
    if (!this.data().vehicles[0]?.lore.hasSpoiler || this.revealed()) {
      for (const survey of this.data().mapSurveys ?? []) {
        const group = byKind.get(survey.kind);
        if (!group) continue;
        for (const cell of survey.cells) {
          group.counts.set(
            cell.locationId,
            (group.counts.get(cell.locationId) ?? 0) + cell.count,
          );
        }
        for (const id of survey.sourceIds) group.sourceIds.add(id);
      }
    }
    return groups.filter((group) => group.counts.size);
  });
  readonly points = computed(() => {
    const groups = this.mapGroups();
    return (this.data().mapLocations ?? []).flatMap((location) => {
      const marks = groups.flatMap((group) => {
        const count = group.counts.get(location.id);
        if (!count) return [];
        return [
          {
            kind: group.kind,
            count,
            description: `${count} ${count === 1 ? group.singular : group.plural}`,
            size: Math.min(10.2, 5.5 + Math.log2(count) * 1.2),
          },
        ];
      });
      return marks.length
        ? [
            {
              ...location,
              marks,
              summary: marks.map((mark) => mark.description).join(' · '),
            },
          ]
        : [];
    });
  });
  readonly measurementGroups = computed(() => {
    const groups = new Map<string, Measurement[]>();
    for (const row of this.data().measurements ?? []) {
      if (row.origin === 'Ficha de terceiros') continue;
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
