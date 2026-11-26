import { Controller, Get, Param, NotFoundException } from '@nestjs/common';
import { CatalogRepository } from '@garage/api/data-access-postgres';
import { catalogIndex, details } from '@garage/shared/domain-catalog';

@Controller()
export class AppController {
  constructor(private readonly repository: CatalogRepository) {}
  @Get('health') async health() {
    await this.repository.read();
    return { status: 'ok' };
  }
  @Get('index') async index() {
    const data = await this.repository.read();
    return catalogIndex(data);
  }
  @Get(':kind/:slug') async detail(
    @Param('kind') kind: string,
    @Param('slug') slug: string,
  ) {
    const result = details(await this.repository.read(), kind, slug);
    if (!result) throw new NotFoundException();
    return result;
  }
}
