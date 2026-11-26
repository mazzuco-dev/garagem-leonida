import { InjectionToken } from '@angular/core';
import type { CatalogIndex, Catalog } from '@garage/catalog/domain';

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
