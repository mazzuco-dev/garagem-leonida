import { Injectable, OnModuleInit, OnModuleDestroy } from '@nestjs/common';
import { Pool } from 'pg';
import { createHash } from 'node:crypto';
import {
  Catalog,
  editorialSnapshot,
  publicCatalog,
} from '@garage/shared/domain-catalog';

@Injectable()
export class CatalogRepository implements OnModuleInit, OnModuleDestroy {
  private readonly pool = new Pool({
    connectionString: process.env['DATABASE_URL'],
    connectionTimeoutMillis: 5000,
  });
  private readonly revision = createHash('sha256')
    .update(JSON.stringify(editorialSnapshot))
    .digest('hex');

  async onModuleInit() {
    const db = await this.pool.connect();
    try {
      await db.query('BEGIN');
      await db.query('SELECT pg_advisory_xact_lock(384921)');
      await db.query(
        'CREATE TABLE IF NOT EXISTS garage_releases (revision text PRIMARY KEY, catalog jsonb NOT NULL)',
      );
      await db.query(
        'INSERT INTO garage_releases (revision,catalog) VALUES ($1,$2) ON CONFLICT DO NOTHING',
        [this.revision, publicCatalog(editorialSnapshot)],
      );
      await db.query('COMMIT');
    } catch (error) {
      await db.query('ROLLBACK');
      throw error;
    } finally {
      db.release();
    }
  }

  async read(): Promise<Catalog> {
    const result = await this.pool.query<{ catalog: Catalog }>(
      'SELECT catalog FROM garage_releases WHERE revision=$1',
      [this.revision],
    );
    return result.rows[0].catalog;
  }

  async onModuleDestroy() {
    await this.pool.end();
  }
}
