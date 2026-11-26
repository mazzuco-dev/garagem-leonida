import catalog from './pilot.json';
import mediaUrls from './media-urls.json';
import type { Catalog } from './contracts';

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
