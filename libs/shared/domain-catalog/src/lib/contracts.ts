export interface Publication {
  id: string;
  status: string;
}
interface Page extends Publication {
  slug: string;
  name: string;
  updatedAt: string;
}
export interface Brand extends Page {
  summary: string;
  inspiration: string;
  heroAssetId?: string;
  logoAssetId?: string;
  sourceIds?: string[];
}
export interface Vehicle extends Page {
  lore: { text: string; sourceIds: string[]; hasSpoiler?: boolean };
  brandId: string;
  class: string;
  aliases: string[];
  assetIds: string[];
  sourceIds: string[];
  variantOfId?: string;
}
export interface Asset {
  id: string;
  path: string;
  alt: string;
  caption?: string;
  credit: string;
  usageBasis: string;
  kind: string;
  sourceId?: string;
}
export interface Catalog {
  version: number;
  brands: Brand[];
  vehicles: Vehicle[];
  appearances: (Publication & {
    brandId: string;
    type: string;
    title: string;
    description: string;
    location?: string;
    assetId?: string;
    sourceIds: string[];
    hasSpoiler: boolean;
  })[];
  comparisons: (Publication & {
    vehicleId: string;
    vehicleAssetId?: string;
    realModelId: string;
    confidence: string;
    sourceIds: string[];
    assetIds: string[];
    observations: { part: string; description: string; sourceIds: string[] }[];
  })[];
  realModels: {
    id: string;
    make: string;
    name: string;
    generation?: string;
    year?: number;
    aliases: string[];
  }[];
  sources: {
    id: string;
    type: string;
    title: string;
    url?: string;
    locator?: string;
    checkedAt: string;
  }[];
  assets: Asset[];
}
