import {
  afterNextRender,
  DestroyRef,
  DOCUMENT,
  inject,
  Injectable,
  signal,
} from '@angular/core';

type Choice = 'granted' | 'denied';
const preferenceKey = 'garagem.analytics-consent.v1';
const cookiePrefix = 'leonidaAnalytics';

declare global {
  interface Window {
    leonidaAnalyticsLayer?: IArguments[];
    [flag: `ga-disable-${string}`]: boolean | undefined;
  }
}

@Injectable({ providedIn: 'root' })
export class AnalyticsConsent {
  private readonly document = inject(DOCUMENT);
  private readonly measurementId = this.document.querySelector<HTMLMetaElement>(
    'meta[name="ga4-measurement-id"]',
  )?.content;
  private started = false;
  readonly available = signal(false);
  readonly choice = signal<Choice | null>(null);
  readonly editing = signal(false);

  constructor() {
    const destroyRef = inject(DestroyRef);
    afterNextRender(() => {
      if (!this.measurementId) return;
      this.available.set(true);
      const restore = () => {
        let stored = null;
        try {
          stored = localStorage.getItem(preferenceKey);
        } catch {
          // Browsers can disable local storage.
        }
        this.apply(stored === 'granted' || stored === 'denied' ? stored : null);
      };
      const listeners = new AbortController();
      window.addEventListener(
        'storage',
        (event) => {
          if (event.key === preferenceKey || event.key === null) restore();
        },
        { signal: listeners.signal },
      );
      window.addEventListener(
        'pageshow',
        (event) => {
          if (event.persisted) restore();
        },
        { signal: listeners.signal },
      );
      destroyRef.onDestroy(() => listeners.abort());
      restore();
    });
  }

  choose(choice: Choice) {
    try {
      localStorage.setItem(preferenceKey, choice);
    } catch {
      // Apply the visitor's choice for this document when storage is unavailable.
    }
    this.apply(choice);
    this.editing.set(false);
  }

  private apply(choice: Choice | null) {
    const id = this.measurementId;
    if (!id) return;
    window[`ga-disable-${id}`] = choice !== 'granted';
    this.choice.set(choice);
    if (choice !== 'granted') {
      if (this.started) {
        for (const cookie of this.document.cookie.split(';')) {
          const name = cookie.trim().split('=')[0];
          if (name.startsWith(cookiePrefix + '_')) {
            this.document.cookie = `${name}=; Max-Age=0; Path=/`;
          }
        }
        // Unload the tag and its history listeners after disabling collection.
        window.location.reload();
      }
      return;
    }
    if (this.started) return;
    this.started = true;
    const layer = (window.leonidaAnalyticsLayer ??= []);
    function gtag(..._commands: unknown[]) {
      // gtag.js consumes the arguments object used by Google's tag snippet.
      layer.push(arguments);
    }
    gtag('consent', 'default', {
      analytics_storage: 'denied',
      ad_storage: 'denied',
      ad_user_data: 'denied',
      ad_personalization: 'denied',
    });
    gtag('consent', 'update', { analytics_storage: 'granted' });
    gtag('js', new Date());
    gtag('config', id, {
      cookie_prefix: cookiePrefix,
      cookie_domain: 'none',
      allow_google_signals: false,
      allow_ad_personalization_signals: false,
    });
    const script = this.document.createElement('script');
    script.async = true;
    script.src = `https://www.googletagmanager.com/gtag/js?id=${id}&l=leonidaAnalyticsLayer`;
    this.document.head.appendChild(script);
  }
}
