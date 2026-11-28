import { mkdir, readFile, writeFile } from 'node:fs/promises';

const configured = process.env.ADSENSE_PUBLISHER_ID?.trim() ?? '';
if (configured && !/^(?:ca-)?pub-\d{16}$/.test(configured)) {
  throw new Error(
    'ADSENSE_PUBLISHER_ID deve conter pub- seguido de 16 dígitos.',
  );
}
const publisher = configured.replace(/^ca-/, '');

const measurementId = process.env.GA4_MEASUREMENT_ID?.trim() ?? '';
if (measurementId && !/^G-[A-Z0-9]+$/.test(measurementId)) {
  throw new Error(
    'GA4_MEASUREMENT_ID deve ser um ID de medição no formato G-XXXXXXXXXX.',
  );
}

const output = new URL('../tmp/adsense/', import.meta.url);
const template = await readFile(
  new URL('../apps/web/src/index.html', import.meta.url),
  'utf8',
);
const tags = [];
if (publisher)
  tags.push(`<meta name="google-adsense-account" content="ca-${publisher}" />`);
if (measurementId)
  tags.push(`<meta name="ga4-measurement-id" content="${measurementId}" />`);
const index = tags.length
  ? template.replace('</head>', tags.join('\n    ') + '\n  </head>')
  : template;
await mkdir(output, { recursive: true });
await writeFile(new URL('index.html', output), index);
await writeFile(
  new URL('ads.txt', output),
  publisher ? `google.com, ${publisher}, DIRECT, f08c47fec0942fa0\n` : '',
);
