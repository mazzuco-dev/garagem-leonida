import { readFileSync, existsSync } from 'node:fs';
import assert from 'node:assert/strict';
import Ajv from 'ajv';

const catalog = JSON.parse(
  readFileSync(process.argv[2] ?? 'libs/catalog/domain/src/lib/pilot.json'),
);
const schema = JSON.parse(
  readFileSync(new URL('./catalog.schema.json', import.meta.url)),
);
const validate = new Ajv({ allErrors: true }).compile(schema);
assert(validate(catalog), JSON.stringify(validate.errors, null, 2));
const byId = new Map();
for (const [collection, records] of Object.entries(catalog)) {
  if (!Array.isArray(records)) continue;
  const slugs = new Set();
  for (const record of records) {
    assert(!byId.has(record.id), 'ID duplicado: ' + record.id);
    byId.set(record.id, { collection, record });
    if (record.slug) {
      assert(!slugs.has(record.slug), 'Slug duplicado: ' + record.slug);
      slugs.add(record.slug);
    }
  }
}
const links = {
  brandId: 'brands',
  observedAtId: 'mapLocations',
  vehicleId: 'vehicles',
  locationId: 'mapLocations',
  vehicleAssetId: 'assets',
  variantOfId: 'vehicles',
  realModelId: 'realModels',
  assetIds: 'assets',
  assetId: 'assets',
  heroAssetId: 'assets',
  logoAssetId: 'assets',
  sourceIds: 'sources',
  sourceId: 'sources',
};
function checkLinks(owner, item) {
  for (const [field, target] of Object.entries(links)) {
    for (const id of [].concat(item[field] ?? [])) {
      const link = byId.get(id);
      assert(
        link?.collection === target,
        owner.id + ' → referência inválida: ' + id,
      );
      assert(
        owner.status !== 'published' || link.record.status !== 'draft',
        owner.id + ' → rascunho: ' + id,
      );
    }
  }
}
for (const { collection, record } of byId.values()) {
  checkLinks(record, record);
  if (collection === 'mapSurveys') {
    assert.equal(
      new Set(record.cells.map((cell) => cell.locationId)).size,
      record.cells.length,
      'Quadrícula duplicada: ' + record.id,
    );
    for (const cell of record.cells) checkLinks(record, cell);
  }
  if (collection === 'brands' && record.status === 'published') {
    assert(
      catalog.vehicles.some(
        (v) =>
          v.brandId === record.id &&
          v.status === 'published' &&
          v.sourceIds.length > 0,
      ),
      'Marca sem veículo publicado com fonte: ' + record.slug,
    );
    assert.equal(
      byId.get(record.logoAssetId)?.record.path,
      '/media/marcas/' + record.slug + '/logo.webp',
      'Logo obrigatório na pasta da marca: ' + record.slug,
    );
  }
  if (collection === 'vehicles' && record.status === 'published') {
    checkLinks(record, record.lore);
    const brand = byId.get(record.brandId).record;
    assert(record.assetIds.length, 'Veículo sem imagem: ' + record.slug);
    for (const id of record.assetIds) {
      const path = byId.get(id).record.path;
      assert(
        path.startsWith('/media/marcas/' + brand.slug + '/') &&
          /^[a-z0-9]+(?:_[a-z0-9]+)*\.webp$/.test(path.split('/').pop()) &&
          !path.endsWith('/logo.webp'),
        'Imagem fora do padrão da marca: ' + path,
      );
    }
  }
  if (record.status === 'published' && 'sourceIds' in record)
    assert(record.sourceIds.length, 'Fonte obrigatória: ' + record.id);
  if (collection === 'comparisons') {
    if (record.status === 'published')
      assert(record.observations.length, 'Comparação sem observações');
    const vehicle = byId.get(record.vehicleId).record;
    const brand = byId.get(vehicle.brandId).record;
    for (const id of record.assetIds) {
      const path = byId.get(id).record.path;
      assert(
        path.startsWith('/media/marcas/' + brand.slug + '/comparacoes/'),
        'Imagem de comparação fora da pasta da marca: ' + path,
      );
    }
    for (const obs of record.observations) {
      checkLinks(record, obs);
      if (record.status === 'published')
        assert(obs.sourceIds.length, 'Observação sem fonte');
    }
  }
  if (collection === 'sources')
    assert(record.url || record.locator, 'Fonte sem localizador: ' + record.id);
  if (collection === 'assets')
    assert(
      existsSync('apps/web/public' + record.path),
      'Imagem ausente: ' + record.path,
    );
}
console.log('Catálogo válido · ' + byId.size + ' registros');
