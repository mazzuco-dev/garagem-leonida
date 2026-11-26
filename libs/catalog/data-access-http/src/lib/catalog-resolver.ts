import {
  RESPONSE_INIT,
  TransferState,
  inject,
  makeStateKey,
} from '@angular/core';
import type { ActivatedRouteSnapshot } from '@angular/router';
import { LOAD_CATALOG, type PageData } from './catalog-api';

export async function resolveCatalog(route: ActivatedRouteSnapshot) {
  const loader = inject(LOAD_CATALOG);
  const state = inject(TransferState);
  const response = inject(RESPONSE_INIT, { optional: true });
  const slug = route.paramMap.get('slug');
  const path = slug
    ? route.data['kind'] + '/' + encodeURIComponent(slug)
    : 'index';
  const key = makeStateKey<PageData>(path);
  if (state.hasKey(key)) {
    const cached = state.get(key, null);
    state.remove(key);
    return cached;
  }
  const value = await loader(path);
  if (response && value === null) response.status = 404;
  if (typeof window === 'undefined') state.set(key, value);
  return value;
}
