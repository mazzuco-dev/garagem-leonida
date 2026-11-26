import {
  Component,
  computed,
  input,
  linkedSignal,
  signal,
} from '@angular/core';
import { base, type IndexItem } from '@garage/shared/domain-catalog';

@Component({
  selector: 'garage-vehicle-gallery',
  template: `
    @if (controls() && items().length) {
      <div class="gallery-toolbar">
        <label
          >Exibir
          <select
            [value]="group()"
            (change)="group.set($any($event.target).value)"
          >
            <option value="all">Todos os veículos</option>
            <option value="models">Modelos-base</option>
            <option value="variants">Variantes</option>
          </select>
        </label>
        <span aria-live="polite">{{ filtered().length }} veículos</span>
      </div>
    }
    <div #grid class="vehicle-grid" tabindex="-1">
      @for (v of visible(); track v.slug) {
        <a class="vehicle-card" [href]="base + '/veiculos/' + v.slug">
          @if (v.photo; as photo) {
            <img
              loading="lazy"
              decoding="async"
              [src]="photo.path"
              alt=""
              width="360"
              height="208"
            />
          }
          <div>
            <small
              >{{ v.brand }} ·
              {{ v.isVariant ? 'Variante' : v.category }}</small
            >
            <strong>{{ v.name }}</strong>
            @if (v.models[0]; as model) {
              <span>{{ model.label }}</span>
            }
            <span class="card-action">Ver detalhes →</span>
          </div>
        </a>
      } @empty {
        <p>Nenhum veículo encontrado para esses filtros.</p>
      }
    </div>
    @if (pages() > 1) {
      <nav class="gallery-pages" aria-label="Paginação de veículos">
        <button
          type="button"
          [disabled]="page() === 0"
          (click)="move(-1, grid)"
        >
          ← Anterior
        </button>
        <span aria-live="polite">{{ page() + 1 }} de {{ pages() }}</span>
        <button
          type="button"
          [disabled]="page() + 1 >= pages()"
          (click)="move(1, grid)"
        >
          Próxima →
        </button>
      </nav>
    }
  `,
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
