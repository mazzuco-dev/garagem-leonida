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
const assets = JSON.parse(
  await readFile(new URL('./pilot.json', manifest), 'utf8'),
).assets;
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
  for (const asset of assets) {
    assert(
      /^\/media\/marcas\/[a-z0-9-]+\/[a-z0-9_-]+\.webp$/.test(asset.path),
      'Caminho WebP inválido: ' + asset.path,
    );
    const body = await readFile(
      new URL('../apps/web/public' + asset.path, import.meta.url),
    );
    const hash = createHash('sha256').update(body).digest('hex').slice(0, 24);
    const relativePath = asset.path
      .slice('/media/'.length)
      .replace(/\.webp$/, '-' + hash + '.webp');
    const key = 'garagem-leonida/' + relativePath;
    urls[asset.id] = new URL(key, cdn).href;
    if (client) {
      await client.send(
        new PutObjectCommand({
          Bucket: process.env.R2_BUCKET,
          Key: key,
          Body: body,
          ContentType: 'image/webp',
          CacheControl: 'public, max-age=31536000, immutable',
        }),
      );
      const response = await fetch(urls[asset.id], {
        method: 'HEAD',
        signal: AbortSignal.timeout(15000),
      });
      assert(
        response.ok &&
          response.headers.get('content-type')?.startsWith('image/webp'),
        'Falha de entrega em ' + urls[asset.id],
      );
    }
  }
} else {
  assert(mode === 'prepare', 'Configure MEDIA_CDN_URL para publicar.');
}
if (mode === 'prepare')
  await writeFile(manifest, JSON.stringify(urls, null, 2) + '\n');
console.log(
  Object.keys(urls).length +
    ' imagens ' +
    (mode === 'publish'
      ? 'publicadas e verificadas no CDN.'
      : 'com URL de CDN para este build.'),
);
