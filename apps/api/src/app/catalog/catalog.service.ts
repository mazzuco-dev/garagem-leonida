import { Injectable } from '@nestjs/common';
import { CatalogRepository } from '@garage/catalog/data-access-postgres';
import { catalogIndex, details } from '@garage/catalog/domain';

@Injectable()
export class CatalogService {
  constructor(private readonly repository: CatalogRepository) {}

  async checkAvailability(): Promise<void> {
    await this.repository.read();
  }

  async index() {
    return catalogIndex(await this.repository.read());
  }

  async detail(kind: string, slug: string) {
    return details(await this.repository.read(), kind, slug);
  }
}
