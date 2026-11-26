import {
  InjectionToken,
  RESPONSE_INIT,
  TransferState,
  inject,
  makeStateKey,
} from '@angular/core';
import { ActivatedRouteSnapshot } from '@angular/router';
import { Brand, Catalog, IndexItem } from '@garage/shared/domain-catalog';

export interface CatalogIndex {
  brands: Brand[];
  vehicles: IndexItem[];
}
export type PageData = CatalogIndex | Catalog | null;
export const LOAD_CATALOG = new InjectionToken<
  (path: string) => Promise<PageData>
>('catalog loader', {
  providedIn: 'root',
  factory: () => (path) => loadFromApi('/api', path),
});
export async function loadFromApi(
  origin: string,
  path: string,
): Promise<PageData> {
  const response = await fetch(origin + '/' + path);
  if (response.status === 404) return null;
  if (!response.ok) throw new Error('Falha ao carregar o catálogo');
  return response.json();
}
export async function resolveCatalog(route: ActivatedRouteSnapshot) {
  const loader = inject(LOAD_CATALOG),
    state = inject(TransferState),
    response = inject(RESPONSE_INIT, { optional: true });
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
