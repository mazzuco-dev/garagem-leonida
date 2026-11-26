import catalog from './lib/pilot.json';
import mediaUrls from './lib/media-urls.json';
import type { Catalog } from './lib/contracts';

export * from './lib/catalog';

const publishedMedia: Record<string, string> = mediaUrls;
export const editorialSnapshot: Catalog = {
  ...catalog,
  assets: catalog.assets.map((asset) => ({
    ...asset,
    path: publishedMedia[asset.id] ?? asset.path,
  })),
};
