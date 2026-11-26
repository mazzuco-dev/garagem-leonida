import { Controller, Get, NotFoundException, Param } from '@nestjs/common';
import { CatalogService } from './catalog.service';

@Controller()
export class CatalogController {
  constructor(private readonly catalog: CatalogService) {}

  @Get('health')
  async health() {
    await this.catalog.checkAvailability();
    return { status: 'ok' };
  }

  @Get('index')
  index() {
    return this.catalog.index();
  }

  @Get(':kind/:slug')
  async detail(@Param('kind') kind: string, @Param('slug') slug: string) {
    const result = await this.catalog.detail(kind, slug);
    if (!result) throw new NotFoundException();
    return result;
  }
}
