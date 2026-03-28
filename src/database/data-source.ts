import 'dotenv/config';

import { DataSource } from 'typeorm';

const isTsRuntime = __filename.endsWith('.ts');

const dataSource = new DataSource({
  type: 'postgres',
  host: process.env.DB_HOST ?? 'localhost',
  port: Number(process.env.DB_PORT ?? 5432),
  username: process.env.DB_USER ?? 'postgres',
  password: process.env.DB_PASSWORD ?? 'postgres',
  database: process.env.DB_NAME ?? 'stepup',
  synchronize: false,
  logging: false,
  // Avoid loading both TS and JS artifacts at once (causes duplicate migrations).
  entities: isTsRuntime ? ['src/**/*.entity.ts'] : ['dist/**/*.entity.js'],
  // IMPORTANT: keep TypeORM migrations separate from our one-off pg scripts.
  migrations: isTsRuntime
    ? ['src/database/typeorm-migrations/*.ts']
    : ['dist/database/typeorm-migrations/*.js'],
});

export default dataSource;

