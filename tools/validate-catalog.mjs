import { readFileSync, existsSync } from 'node:fs';
import assert from 'node:assert/strict';
import Ajv from 'ajv';

const catalog = JSON.parse(
  readFileSync(
    process.argv[2] ?? 'libs/shared/domain-catalog/src/lib/pilot.json',
  ),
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
  vehicleId: 'vehicles',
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
  if (record.status === 'published' && 'sourceIds' in record)
    assert(record.sourceIds.length, 'Fonte obrigatória: ' + record.id);
  if (collection === 'comparisons') {
    if (record.status === 'published')
      assert(record.observations.length, 'Comparação sem observações');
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
