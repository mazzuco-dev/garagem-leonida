import {
  afterNextRender,
  afterRenderEffect,
  Component,
  DOCUMENT,
  inject,
  Injector,
  ElementRef,
  viewChild,
} from '@angular/core';
import {
  RouterOutlet,
  Router,
  RouterLink,
  RouterLinkActive,
} from '@angular/router';
import { AnalyticsConsent } from './analytics-consent';
import { SearchBox } from '@garage/catalog/ui';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet, RouterLink, RouterLinkActive, SearchBox],
  templateUrl: './app.html',
})
export class App {
  readonly analytics = inject(AnalyticsConsent);
  readonly router = inject(Router);

  private readonly injector = inject(Injector);
  private readonly metricsTitle =
    viewChild<ElementRef<HTMLElement>>('metricsTitle');

  openAnalyticsPreferences() {
    this.analytics.editing.set(true);
    afterNextRender(() => this.metricsTitle()?.nativeElement.focus(), {
      injector: this.injector,
    });
  }

  constructor() {
    const document = inject(DOCUMENT);
    const publisher = document.querySelector<HTMLMetaElement>(
      'meta[name="google-adsense-account"]',
    )?.content;
    if (!publisher) return;

    const loadAds = afterRenderEffect(() => {
      if (
        !this.router.lastSuccessfulNavigation() ||
        !this.router.routerState.snapshot.root.firstChild?.data['catalog']
      )
        return;

      const script = document.createElement('script');
      script.async = true;
      script.crossOrigin = 'anonymous';
      script.src = `https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${publisher}`;
      document.head.appendChild(script);
      loadAds.destroy();
    });
  }
}
