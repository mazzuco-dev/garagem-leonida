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
const brandIntro = brand.match(
  /<h1[^>]*>Vapid Motor Company<\/h1>([\s\S]*?)<\/section>/,
)?.[1];
assert(brandIntro?.includes('Jason Duval'));
assert(!brandIntro.includes('Lore no jogo'));
assert(brandIntro.includes('Inspiração real') && brandIntro.includes('Ford'));
assert(
  !brand.includes('id="inspiracoes"') &&
    !brand.includes('href="' + base + '/marcas/vapid#inspiracoes"'),
);
assert(brand.indexOf('id="veiculos"') < brand.indexOf('id="visao-geral"'));
assert(brand.includes('href="' + base + '/veiculos/ganado"'));
const vehicle = await page(base + '/veiculos/ganado');
const vehicleIntro = vehicle.match(
  /<h1[^>]*>Ganado<\/h1>([\s\S]*?)<\/section>/,
)?.[1];
assert(
  vehicleIntro?.includes('id="lore"') && vehicleIntro.includes('Jason Duval'),
);
assert(!vehicleIntro.includes('Lore no jogo'));
assert(!vehicle.includes('class="tabs"'));
assert(vehicle.indexOf('id="comparacao"') < vehicle.indexOf('id="fontes"'));
assert(vehicle.includes('href="' + base + '/marcas/vapid#veiculos"'));
assert(
  vehicle.includes('Ford Ranchero 1970') && vehicle.includes('Mercury Cougar'),
);
assert(vehicle.includes('https://www.gtabase.com/vehicles/gta-6/ganado'));
const variant = await page(base + '/veiculos/vapid-smush-ganado');
assert(variant.includes('casa de sucos abandonada em Gellhorn'));
const spoiler = await page(base + '/veiculos/dundreary-sal-s-chino');
assert.match(
  spoiler,
  /<details[^>]*>\s*<summary[^>]*>Ler história com spoilers<\/summary>/,
);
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
  assert.equal(
    brand.vehicleCount,
    index.vehicles.filter((v) => v.brandSlug === brand.slug).length,
  );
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
