import catalog from './lib/pilot.json';
import mediaUrls from './lib/media-urls.json';
import type { Catalog } from './lib/contracts';

export * from './lib/catalog';

const publishedMedia: Record<string, string> = mediaUrls;
function loadSnapshot(): Catalog {
  return {
    ...catalog,
    assets: catalog.assets.map((asset) => ({
      ...asset,
      path: publishedMedia[asset.id] ?? asset.path,
    })),
  };
}

export const editorialSnapshot = /* @__PURE__ */ loadSnapshot();
