import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile, writeFile } from 'node:fs/promises';

const manifest = new URL(
  '../libs/catalog/domain/src/lib/media-urls.json',
  import.meta.url,
);
const origin = process.env.MEDIA_CDN_URL;
const urls = {};
if (origin) {
  const cdn = new URL(origin);
  assert(
    cdn.protocol === 'https:' && cdn.origin === origin.replace(/\/$/, ''),
    'MEDIA_CDN_URL deve ser uma origem HTTPS.',
  );
  const catalog = JSON.parse(
    await readFile(new URL('pilot.json', manifest), 'utf8'),
  );
  for (const { id, path } of catalog.assets) {
    const prefix = '/media/marcas/';
    assert(path.startsWith(prefix), 'Imagem fora do catálogo: ' + path);
    const filename = path.slice(prefix.length).replaceAll('-', '_');
    const url = new URL('/garagem-leonida/' + filename, cdn);
    const bytes = await readFile(
      new URL('../apps/web/public' + path, import.meta.url),
    );
    url.searchParams.set(
      'v',
      createHash('sha256').update(bytes).digest('hex').slice(0, 24),
    );
    urls[id] = url.href;
  }
}
await writeFile(manifest, JSON.stringify(urls, null, 2) + '\n');
console.log(
  Object.keys(urls).length + ' imagens com URL de CDN para este build.',
);
