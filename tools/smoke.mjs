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
const kitCar = await page(base + '/veiculos/reynolds-kit-car');
assert(kitCar.includes('Na foto: Kellison J4R de competição'));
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

const index = JSON.parse(await page('/api/index'));
for (const vehicle of index.vehicles) {
  assert(vehicle.models.length > 0, 'Comparação ausente: ' + vehicle.slug);
}
assert(brand.includes('class="vehicle-grid"'), 'Galeria SSR da marca ausente');
assert(
  vehicle.includes('/comparacoes/ford_ranchero_1970.webp'),
  'Imagem de comparação fora da pasta da marca',
);
const directory = await page(base + '/marcas');
for (const brand of index.brands) {
  assert(
    index.vehicles.some((v) => v.brandSlug === brand.slug),
    brand.slug,
  );
  assert(directory.includes(base + '/marcas/' + brand.slug), brand.name);
  assert(brand.logo && directory.includes(brand.logo), brand.name);
  assert(
    new URL(brand.logo, origin).pathname.endsWith('/logo.webp'),
    brand.logo,
  );
}
const grotti = index.brands.find((brand) => brand.slug === 'grotti');
assert(grotti?.logo);
assert((await page(base + '/marcas/grotti')).includes(grotti.logo));
const emblem = await fetch(new URL(grotti.logo, origin));
assert(
  emblem.ok && emblem.headers.get('content-type')?.startsWith('image/webp'),
);
console.log(index.brands.length + ' fichas de fabricantes no diretório.');
