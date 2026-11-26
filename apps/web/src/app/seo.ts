import { DOCUMENT, Injectable, inject } from '@angular/core';
import { RouterStateSnapshot, TitleStrategy } from '@angular/router';
import { Meta, Title } from '@angular/platform-browser';
import { Catalog } from '@garage/shared/domain-catalog';

@Injectable()
export class CatalogTitles extends TitleStrategy {
  private readonly doc = inject(DOCUMENT);
  private readonly title = inject(Title);
  private readonly meta = inject(Meta);
  override updateTitle(snapshot: RouterStateSnapshot) {
    const page = snapshot.root.firstChild;
    const detail = page?.paramMap.has('slug');
    const data = detail ? (page?.data['catalog'] as Catalog | null) : null;
    const brand = data?.brands[0];
    const vehicle =
      page?.data['kind'] === 'veiculos' ? data?.vehicles[0] : undefined;
    const title =
      this.buildTitle(snapshot) ??
      (brand
        ? (vehicle?.name ?? brand.name) + ' | Garagem de Leonida'
        : 'Página não encontrada');
    this.title.setTitle(title);
    this.meta.updateTag({ property: 'og:title', content: title });
    this.meta.updateTag({
      name: 'description',
      content: brand
        ? vehicle
          ? vehicle.name +
            ' · ' +
            brand.name +
            '. Conheça sua história no jogo e as referências do design no mundo real.'
          : brand.name +
            ' · ' +
            brand.summary +
            '. Explore veículos, aparições e referências reais.'
        : 'Explore marcas e veículos de Leonida e suas possíveis inspirações no mundo real.',
    });
    const path = snapshot.url.split(/[?#]/)[0];
    const canonical =
      this.doc.querySelector<HTMLLinkElement>('link[rel=canonical]') ??
      this.doc.createElement('link');
    canonical.rel = 'canonical';
    canonical.setAttribute('href', path);
    this.doc.head.appendChild(canonical);
    const asset = data?.assets.find(
      (a) =>
        a.id ===
        (vehicle?.assetIds[0] ?? brand?.heroAssetId ?? brand?.logoAssetId),
    );
    if (asset)
      this.meta.updateTag({ property: 'og:image', content: asset.path });
    else this.meta.removeTag("property='og:image'");
  }
}
