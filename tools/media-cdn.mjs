import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile, writeFile } from 'node:fs/promises';
import { PutObjectCommand, S3Client } from '@aws-sdk/client-s3';

const mode = process.argv[2];
assert(['prepare', 'publish'].includes(mode), 'Use prepare ou publish.');
const manifest = new URL(
  '../libs/shared/domain-catalog/src/lib/media-urls.json',
  import.meta.url,
);
const catalog = JSON.parse(
  await readFile(new URL('./pilot.json', manifest), 'utf8'),
);
const assets = catalog.assets;
const origin = process.env.MEDIA_CDN_URL;
const urls = {};
if (origin) {
  const cdn = new URL(origin);
  assert(
    cdn.protocol === 'https:' && cdn.origin === origin.replace(/\/$/, ''),
    'MEDIA_CDN_URL deve ser uma origem HTTPS.',
  );
  let client;
  if (mode === 'publish') {
    const {
      R2_ACCOUNT_ID,
      R2_BUCKET,
      AWS_ACCESS_KEY_ID,
      AWS_SECRET_ACCESS_KEY,
    } = process.env;
    assert(
      /^[a-f0-9]{32}$/i.test(R2_ACCOUNT_ID ?? '') &&
        R2_BUCKET &&
        AWS_ACCESS_KEY_ID &&
        AWS_SECRET_ACCESS_KEY,
      'Configure a conta, o bucket e as credenciais R2 no ambiente.',
    );
    client = new S3Client({
      region: 'auto',
      endpoint: 'https://' + R2_ACCOUNT_ID + '.r2.cloudflarestorage.com',
      forcePathStyle: true,
      credentials: {
        accessKeyId: AWS_ACCESS_KEY_ID,
        secretAccessKey: AWS_SECRET_ACCESS_KEY,
      },
    });
  }
  const keys = new Set();
  const objects = await Promise.all(
    assets.map(async (asset) => {
      const match =
        /^\/media\/marcas\/([a-z0-9]+(?:-[a-z0-9]+)*)\/(comparacoes\/)?([a-z0-9]+(?:[_-][a-z0-9]+)*)\.webp$/.exec(
          asset.path,
        );
      assert(match, 'Caminho WebP inválido: ' + asset.path);
      const folder = match[1].replaceAll('-', '_');
      const filename =
        (match[2] ?? '') + match[3].replaceAll('-', '_') + '.webp';
      const key = 'garagem-leonida/' + folder + '/' + filename;
      assert(!keys.has(key), 'Chave duplicada: ' + key);
      keys.add(key);
      const body = await readFile(
        new URL('../apps/web/public' + asset.path, import.meta.url),
      );
      const hash = createHash('sha256').update(body).digest('hex');
      const url = new URL(key, cdn);
      url.searchParams.set('v', hash.slice(0, 24));
      return { key, body, hash, url: url.href, id: asset.id };
    }),
  );
  for (const obj of objects) urls[obj.id] = obj.url;
  if (client) {
    const selection = process.argv[3];
    assert(
      !selection || selection === '--comparacoes',
      'Seleção de mídia inválida',
    );
    const selected = selection
      ? objects.filter((obj) => obj.key.includes('/comparacoes/'))
      : objects;
    const foldersWithPhotos = new Set(
      objects
        .filter((obj) => obj.key.includes('/comparacoes/'))
        .map((obj) => obj.key.slice(0, obj.key.lastIndexOf('/') + 1)),
    );
    for (const brand of catalog.brands.filter(
      (b) => b.status === 'published',
    )) {
      const folder =
        'garagem-leonida/' + brand.slug.replaceAll('-', '_') + '/comparacoes/';
      if (!foldersWithPhotos.has(folder)) {
        await client.send(
          new PutObjectCommand({
            Bucket: process.env.R2_BUCKET,
            Key: folder,
            Body: Buffer.alloc(0),
          }),
        );
      }
    }
    const pending = selected.values();
    async function publishNext() {
      for (const { key, body, hash, url } of pending) {
        try {
          await client.send(
            new PutObjectCommand({
              Bucket: process.env.R2_BUCKET,
              Key: key,
              Body: body,
              ContentType: 'image/webp',
              CacheControl: 'public, max-age=3600, must-revalidate',
            }),
          );
          const response = await fetch(url, {
            signal: AbortSignal.timeout(20000),
          });
          assert(
            response.ok &&
              response.headers.get('content-type')?.startsWith('image/webp'),
            'CDN HTTP ' + response.status,
          );
          const delivered = createHash('sha256')
            .update(Buffer.from(await response.arrayBuffer()))
            .digest('hex');
          assert.equal(delivered, hash, 'Conteúdo divergente no CDN');
          console.log('Verificado: ' + key);
        } catch (error) {
          const status = error.$metadata?.httpStatusCode;
          throw new Error(
            'Falha em ' +
              key +
              ' (' +
              (status ? error.name : error.message) +
              (status ? ' HTTP ' + status : '') +
              ').',
          );
        }
      }
    }
    await Promise.all(Array.from({ length: 6 }, publishNext));
    console.log(selected.length + ' imagens publicadas e verificadas no CDN.');
  }
} else {
  assert(mode === 'prepare', 'Configure MEDIA_CDN_URL para publicar.');
}
if (mode === 'prepare')
  await writeFile(manifest, JSON.stringify(urls, null, 2) + '\n');
if (mode === 'prepare')
  console.log(
    Object.keys(urls).length + ' imagens com URL de CDN para este build.',
  );
