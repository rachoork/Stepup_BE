import 'dotenv/config';
import { Client } from 'pg';

async function run(): Promise<void> {
  const client = new Client({
    host: process.env.DB_HOST ?? 'localhost',
    port: Number(process.env.DB_PORT ?? 5432),
    user: process.env.DB_USER ?? 'postgres',
    password: process.env.DB_PASSWORD ?? 'postgres',
    database: process.env.DB_NAME ?? 'stepup',
  });

  await client.connect();
  try {
    await client.query('BEGIN');

    await client.query(`
      CREATE TABLE IF NOT EXISTS judge0_languages (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        language VARCHAR(64) UNIQUE NOT NULL,
        language_id INT UNIQUE NOT NULL
      )
    `);

    await client.query(`
      INSERT INTO judge0_languages (language, language_id)
      VALUES
        ('Python 3', 71),
        ('Java', 62),
        ('C++', 54),
        ('JavaScript', 63),
        ('Ruby', 40),
        ('Rust', 41),
        ('Go', 22),
        ('PHP', 34),
        ('Kotlin', 27),
        ('Swift', 44)
      ON CONFLICT (language) DO UPDATE SET
        language_id = EXCLUDED.language_id
    `);

    await client.query('COMMIT');
    console.log('judge0_languages migration complete.');
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    await client.end();
  }
}

void run();
