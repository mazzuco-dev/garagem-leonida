import type { Catalog } from './contracts';
export type * from './contracts';

export function publicCatalog(data: Catalog): Catalog {
  const documentedVehicles = data.vehicles.filter(
    (item) => item.status === 'published' && item.sourceIds.length > 0,
  );
  const manufacturers = new Set(documentedVehicles.map((v) => v.brandId));
  const brands = data.brands.filter(
    (item) => item.status === 'published' && manufacturers.has(item.id),
  );
  const vehicles = documentedVehicles.filter((item) =>
    brands.some((b) => b.id === item.brandId),
  );
  const appearances = data.appearances.filter(
    (item) =>
      item.status === 'published' && brands.some((b) => b.id === item.brandId),
  );
  const comparisons = data.comparisons.filter(
    (item) =>
      item.status === 'published' &&
      vehicles.some((v) => v.id === item.vehicleId),
  );
  const realModels = data.realModels.filter((item) =>
    comparisons.some((c) => c.realModelId === item.id),
  );
  const vehicleIds = new Set(vehicles.map((v) => v.id));
  function evidence<
    T extends { status: string; vehicleId: string; sourceIds: string[] },
  >(rows?: T[]) {
    return (rows ?? []).filter(
      (r) =>
        r.status === 'published' &&
        vehicleIds.has(r.vehicleId) &&
        r.sourceIds.length,
    );
  }
  const measurements = evidence(data.measurements);
  const mapSurveys = evidence(data.mapSurveys);
  const acquisitions = evidence(data.acquisitions);
  const attributes = evidence(data.attributes);
  const observedLocations = new Set([
    ...acquisitions.map((row) => row.observedAtId),
    ...mapSurveys.flatMap((s) => s.cells.map((c) => c.locationId)),
  ]);
  const mapLocations =
    data.mapLocations?.filter((loc) => observedLocations.has(loc.id)) ?? [];
  const usedAssets = new Set([
    ...brands.flatMap((b) => [b.heroAssetId, b.logoAssetId]),
    ...vehicles.flatMap((v) => v.assetIds),
    ...appearances.map((a) => a.assetId),
    ...comparisons.flatMap((c) => [c.vehicleAssetId, ...c.assetIds]),
  ]);
  const assets = data.assets.filter((a) => usedAssets.has(a.id));
  const usedSources = new Set([
    ...brands.flatMap((b) => b.sourceIds ?? []),
    ...assets.map((a) => a.sourceId),
    ...[...measurements, ...acquisitions, ...attributes, ...mapSurveys].flatMap(
      (row) => row.sourceIds,
    ),
    ...vehicles.flatMap((v) => [...v.sourceIds, ...v.lore.sourceIds]),
    ...appearances.flatMap((a) => a.sourceIds),
    ...comparisons.flatMap((c) => [
      ...c.sourceIds,
      ...c.observations.flatMap((o) => o.sourceIds),
    ]),
  ]);
  return {
    version: data.version,
    measurements,
    acquisitions,
    attributes,
    mapLocations,
    mapSurveys,
    brands,
    vehicles,
    appearances,
    comparisons,
    realModels,
    assets,
    sources: data.sources.filter((s) => usedSources.has(s.id)),
  };
}

export function catalogIndex(data: Catalog) {
  const assets = new Map(data.assets.map((a) => [a.id, a]));
  const brands = data.brands.map((b) => ({
    ...b,
    vehicleCount: data.vehicles.filter((v) => v.brandId === b.id).length,
    logo: assets.get(b.logoAssetId ?? '')?.path,
    cover: assets.get(b.heroAssetId ?? '')?.path,
  }));
  return { brands, vehicles: vehicleIndex(data) };
}
export type CatalogIndex = ReturnType<typeof catalogIndex>;

export function modelName(model: Catalog['realModels'][number]) {
  return [model.make, model.name, model.year].filter(Boolean).join(' ');
}

export const performanceIndicators = [
  { key: 'velocidade', label: 'Velocidade' },
  { key: 'aceleracao', label: 'Aceleração' },
  { key: 'asfalto', label: 'Controle no asfalto' },
  { key: 'fora-de-estrada', label: 'Controle fora de estrada' },
  { key: 'resistencia', label: 'Resistência' },
] as const;
type IndicatorKey = (typeof performanceIndicators)[number]['key'];
type PerformanceScores = Partial<Record<IndicatorKey, number>>;

export function vehicleIndex(data: Catalog) {
  const scores = new Map<string, PerformanceScores>();
  for (const row of data.measurements ?? []) {
    if (row.origin !== 'Indicador do jogo' || row.unit !== '/10') continue;
    const indicator = performanceIndicators.find(
      (item) => item.label === row.metric,
    );
    if (!indicator) continue;
    const vehicleScores = scores.get(row.vehicleId) ?? {};
    vehicleScores[indicator.key] = Math.max(
      vehicleScores[indicator.key] ?? row.value,
      row.value,
    );
    scores.set(row.vehicleId, vehicleScores);
  }
  return data.vehicles.map((v) => {
    const brand = data.brands.find((b) => b.id === v.brandId)!;
    const refs = data.comparisons
      .filter((c) => c.vehicleId === v.id)
      .map((c) => data.realModels.find((m) => m.id === c.realModelId)!);
    return {
      slug: v.slug,
      isVariant: Boolean(v.variantOfId),
      name: v.name,
      aliases: v.aliases,
      category: v.class,
      performance: scores.get(v.id),
      brand: brand.name,
      brandSlug: brand.slug,
      photo: data.assets.find((a) => a.id === v.assetIds[0]),
      models: refs.map((m) => ({
        label: modelName(m),
        terms: [m.make, m.name, modelName(m), ...m.aliases],
      })),
    };
  });
}
export type IndexItem = ReturnType<typeof vehicleIndex>[number];
export function normalize(value: string) {
  return value
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .trim()
    .replace(/\s+/g, ' ')
    .toLocaleLowerCase('pt-BR');
}
export function search(
  index: IndexItem[],
  q: string,
  brand: string,
  category: string,
  minimums: ReadonlyArray<{ key: IndicatorKey; minimum: number }> = [],
) {
  const term = normalize(q);
  const rank = (s: string) => {
    const v = normalize(s);
    return v === term ? 0 : v.startsWith(term) ? 1 : v.includes(term) ? 2 : 3;
  };
  return index
    .filter(
      (v) =>
        (!brand || v.brandSlug === brand) &&
        (!category || v.category === category) &&
        minimums.every(({ key, minimum }) => {
          const score = v.performance?.[key];
          return score !== undefined && score >= minimum;
        }),
    )
    .map((v) => ({
      ...v,
      match:
        term && v.models.find((m) => m.terms.some((t) => rank(t) < 3))?.label,
      score: Math.min(
        ...[
          v.name,
          v.brand,
          ...v.aliases,
          ...v.models.flatMap((m) => m.terms),
        ].map(rank),
      ),
    }))
    .filter((v) => v.score < 3)
    .sort((a, b) => a.score - b.score || a.name.localeCompare(b.name, 'pt-BR'));
}

export function details(
  data: Catalog,
  kind: string,
  slug: string,
): Catalog | null {
  const vehicle =
    kind === 'veiculos'
      ? data.vehicles.find((v) => v.slug === slug)
      : undefined;
  const brand = vehicle
    ? data.brands.find((b) => b.id === vehicle.brandId)
    : kind === 'marcas'
      ? data.brands.find((b) => b.slug === slug)
      : undefined;
  if (!brand) return null;
  const page = publicCatalog({
    ...data,
    ...(!vehicle && {
      measurements: [],
      acquisitions: [],
      mapSurveys: [],
      attributes: [],
    }),
    brands: [brand],
    vehicles: vehicle ? [vehicle] : data.vehicles,
  });
  if (vehicle) {
    page.relatedVehicles = data.vehicles
      .filter(
        (v) =>
          v.status === 'published' &&
          v.sourceIds.length &&
          (v.variantOfId === vehicle.id || v.id === vehicle.variantOfId),
      )
      .map(({ name, slug }) => ({ name, slug }));
  }
  return page;
}
