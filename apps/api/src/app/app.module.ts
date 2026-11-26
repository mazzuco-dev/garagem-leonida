import { Module } from '@nestjs/common';
import { CatalogRepository } from '@garage/api/data-access-postgres';
import { AppController } from './app.controller';

@Module({ controllers: [AppController], providers: [CatalogRepository] })
export class AppModule {}
