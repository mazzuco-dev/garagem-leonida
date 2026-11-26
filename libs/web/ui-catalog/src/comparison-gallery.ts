import {
  afterNextRender,
  Component,
  computed,
  DestroyRef,
  ElementRef,
  inject,
  input,
  signal,
  viewChild,
} from '@angular/core';
import type { Asset } from '@garage/shared/domain-catalog';

@Component({
  selector: 'garage-comparison-gallery',
  templateUrl: './comparison-gallery.html',
  styleUrl: './comparison-gallery.css',
})
export class ComparisonGallery {
  readonly vehicleName = input.required<string>();
  readonly modelName = input.required<string>();
  readonly gamePhoto = input<Asset>();
  readonly realPhoto = input<Asset>();
  readonly confidence = input.required<string>();
  readonly sourceUrl = input<string>();
  readonly frames = computed(() => [
    { label: 'No jogo', name: this.vehicleName(), photo: this.gamePhoto() },
    {
      label: 'Inspiração real',
      name: this.modelName(),
      photo: this.realPhoto(),
    },
  ]);
  readonly selected = signal<number | null>(null);
  readonly enlarged = signal<number | null>(null);

  private readonly strip = viewChild.required<ElementRef<HTMLElement>>('strip');

  constructor() {
    const destroyRef = inject(DestroyRef);
    afterNextRender(() => {
      const track = this.strip().nativeElement;
      const observer = new ResizeObserver(() => this.syncSelection(track));
      observer.observe(track);
      destroyRef.onDestroy(() => observer.disconnect());
    });
  }

  select(index: number, track: HTMLElement) {
    track.scrollTo({ left: index * track.clientWidth });
    this.syncSelection(track);
  }

  syncSelection(track: HTMLElement) {
    if (track.clientWidth) {
      this.selected.set(Math.round(track.scrollLeft / track.clientWidth));
    }
  }

  open(event: MouseEvent, index: number, viewer: HTMLDialogElement) {
    if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey)
      return;
    event.preventDefault();
    this.enlarged.set(index);
    viewer.showModal();
  }

  restoreFocus(track: HTMLElement) {
    const index = this.enlarged();
    this.enlarged.set(null);
    if (index === null) return;
    this.select(index, track);
    track
      .querySelectorAll('figure')
      [index]?.querySelector('a')
      ?.focus({ preventScroll: true });
  }

  switchEnlarged(index: number, track: HTMLElement) {
    if (!this.frames()[index]?.photo) return;
    this.enlarged.set(index);
    this.select(index, track);
  }
}
