import assert from 'node:assert/strict';
const origin = process.env.SITE_URL ?? 'http://localhost:4000';
const base = '/garagem-de-leonida';
async function page(path, status = 200) {
  const response = await fetch(origin + path);
  assert.equal(response.status, status, path);
  return response.text();
}
assert.equal(JSON.parse(await page('/api/health')).status, 'ok');
const brand = await page(base + '/marcas/vapid');
assert.match(brand, /<h1[^>]*>Vapid Motor Company<\/h1>/);
assert(brand.includes(base + '/veiculos/ganado#comparacao'));
const vehicle = await page(base + '/veiculos/ganado');
assert(
  vehicle.includes('id="comparacao"') &&
    vehicle.includes('Possível inspiração'),
);
for (const q of ['Ganado', 'Ranchero']) {
  const results = await page(base + '/veiculos?q=' + q + '&marca=vapid');
  assert(results.includes('href="' + base + '/veiculos/ganado"'));
}
assert(
  (await page(base + '/veiculos?q=Ranchero&classe=Inexistente')).includes(
    'Nenhum veículo encontrado',
  ),
);
await page(base + '/marcas/inexistente', 404);
await page('/api/veiculos/inexistente', 404);
assert((await page('/sitemap.xml')).includes(base + '/marcas/vapid'));
console.log(
  'Fluxo do catálogo, PostgreSQL, filtros, sitemap e 404 verificados.',
);
