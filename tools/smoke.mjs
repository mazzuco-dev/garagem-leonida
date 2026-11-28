import assert from 'node:assert/strict';
const origin = process.env.SITE_URL ?? 'http://localhost:4010';
async function page(path, status = 200) {
  const response = await fetch(origin + path);
  assert.equal(response.status, status, path);
  return response.text();
}
assert.equal(JSON.parse(await page('/api/health')).status, 'ok');
const brand = await page('/marcas/vapid');
assert.match(brand, /<h1[^>]*>Vapid Motor Company<\/h1>/);
const brandIntro = brand.match(
  /<h1[^>]*>Vapid Motor Company<\/h1>([\s\S]*?)<\/section>/,
)?.[1];
assert(brandIntro?.includes('Jason Duval'));
assert(!brandIntro.includes('Lore no jogo'));
assert(brandIntro.includes('Inspiração real') && brandIntro.includes('Ford'));
assert(
  !brand.includes('id="inspiracoes"') &&
    !brand.includes('href="/marcas/vapid#inspiracoes"'),
);
assert(brand.indexOf('id="veiculos"') < brand.indexOf('id="visao-geral"'));
assert(brand.includes('href="/veiculos/ganado"'));
const vehicle = await page('/veiculos/ganado');
const vehicleIntro = vehicle.match(
  /<h1[^>]*>Ganado<\/h1>([\s\S]*?)<\/section>/,
)?.[1];
assert(
  vehicleIntro?.includes('id="lore"') && vehicleIntro.includes('Jason Duval'),
);
assert(!vehicleIntro.includes('Lore no jogo'));
assert(vehicle.includes('id="desempenho"') && vehicle.includes('4,7'));
assert(
  vehicle.includes('Key Lento') &&
    vehicle.includes('/media/mapas/leonida.webp'),
);
const citrus = await page('/veiculos/vapid-citrus-ganado');
assert(citrus.includes('2 aparições'));
const devanity = await page('/veiculos/albany-59-devanity');
const map = devanity.split('class="map-viewport"')[1]?.split('<figcaption')[0];
assert(map?.includes('/media/mapas/leonida.webp'));
for (const kind of ['photos', 'community', 'parking']) {
  assert.match(map, new RegExp(`class="spot"[^>]*data-kind="${kind}"`));
}
assert(!devanity.includes('Dados do mapa'));
assert(citrus.includes('Citrus Ganado') && citrus.includes('id="desempenho"'));
const cavalcade = await page('/veiculos/albany-cavalcade-xl');
assert(
  cavalcade.includes('Estacionamento') &&
    cavalcade.includes('/media/mapas/leonida.webp'),
);
const sections = ['comparacao', 'desempenho', 'onde-encontrar'].map((id) =>
  vehicle.indexOf(`id="${id}"`),
);
assert(sections[0] >= 0 && sections[0] < sections[1] && sections[1] < sections[2]);
assert(!vehicle.includes('class="tabs"') && !brand.includes('class="tabs"'));
assert(vehicle.includes('aria-label="Aumentar zoom"'));
assert(vehicle.includes('href="/marcas/vapid#veiculos"'));
assert(
  vehicle.includes('Ford Ranchero 1970') && vehicle.includes('Mercury Cougar'),
);
assert(vehicle.includes('https://www.gtabase.com/vehicles/gta-6/ganado'));
const variant = await page('/veiculos/vapid-smush-ganado');
assert(variant.includes('casa de sucos abandonada em Gellhorn'));
const spoiler = await page('/veiculos/dundreary-sal-s-chino');
assert.match(
  spoiler,
  /<details[^>]*>\s*<summary[^>]*>Ler história com spoilers<\/summary>/,
);
const kitCar = await page('/veiculos/reynolds-kit-car');
assert(kitCar.includes('Na foto: Kellison J4R de competição'));
assert(
  vehicle.includes('id="comparacao"') &&
    vehicle.includes('Possível inspiração'),
);
for (const q of ['Ganado', 'Ranchero']) {
  const results = await page('/veiculos?q=' + q + '&marca=vapid');
  assert(results.includes('href="/veiculos/ganado"'));
}
const ganadoFilters = '/veiculos?q=Ranchero&marca=vapid&velocidade=4.7';
assert(
  (await page(ganadoFilters + '&aceleracao=5.3')).includes('href="/veiculos/ganado"'),
);
assert(
  !(await page(ganadoFilters + '&aceleracao=5.4')).includes('href="/veiculos/ganado"'),
);
assert(
  (await page('/veiculos?velocidade=0&q=Golfer&marca=vapid')).includes('Nenhum veículo encontrado'),
);
assert(
  (await page('/veiculos?q=Ranchero&classe=Inexistente')).includes(
    'Nenhum veículo encontrado',
  ),
);
await page('/marcas/inexistente', 404);
await page('/api/veiculos/inexistente', 404);
const sitemap = await page('/sitemap.xml');
assert(
  sitemap.includes('/marcas/vapid') && !sitemap.includes('/garagem-de-leonida'),
);
assert.match(await page('/'), /<link[^>]*rel="canonical"[^>]*href="\/"/);
for (const path of ['/', '/marcas/vapid', '/veiculos?q=Ganado&marca=vapid']) {
  const legacy = '/garagem-de-leonida' + (path === '/' ? '' : path);
  const response = await fetch(origin + legacy, { redirect: 'manual' });
  assert.equal(response.status, 308, legacy);
  assert.equal(response.headers.get('location'), path);
}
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
const directory = await page('/marcas');
for (const brand of index.brands) {
  assert(
    index.vehicles.some((v) => v.brandSlug === brand.slug),
    brand.slug,
  );
  assert(directory.includes('/marcas/' + brand.slug), brand.name);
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
assert((await page('/marcas/grotti')).includes(grotti.logo));
const emblem = await fetch(new URL(grotti.logo, origin));
assert(
  emblem.ok && emblem.headers.get('content-type')?.startsWith('image/webp'),
);
console.log(index.brands.length + ' fichas de fabricantes no diretório.');
