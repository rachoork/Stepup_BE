import 'dotenv/config';

import { existsSync, readFileSync } from 'fs';
import { dirname, resolve } from 'path';
import { Client } from 'pg';

import { importTddCorpus } from '../src/database/seeds/tdd-corpus-import';

function isMissingRelationError(error: unknown): boolean {
  return (
    typeof error === 'object' &&
    error !== null &&
    'code' in error &&
    (error as { code: string }).code === '42P01'
  );
}

function makeClient(): Client {
  return new Client({
    host: process.env.DB_HOST ?? 'localhost',
    port: Number(process.env.DB_PORT ?? 5432),
    user: process.env.DB_USER ?? 'postgres',
    password: process.env.DB_PASSWORD ?? 'postgres',
    database: process.env.DB_NAME ?? 'stepup',
  });
}

async function main(): Promise<void> {
  const mode = (process.argv[2] ?? 'upsert') as 'upsert' | 'replace';
  if (mode !== 'upsert' && mode !== 'replace') {
    throw new Error(`Invalid mode "${mode}". Use upsert or replace.`);
  }
  const filePath = resolve(process.cwd(), process.argv[3] ?? 'questions.json');
  const jsonText = readFileSync(filePath, 'utf-8');
  const topicsPath = resolve(dirname(filePath), 'topics_index.json');
  const topicsIndexJson = existsSync(topicsPath) ? readFileSync(topicsPath, 'utf-8') : undefined;
  const client = makeClient();
  await client.connect();
  let inTransaction = false;
  try {
    await client.query('BEGIN');
    inTransaction = true;
    const { imported } = await importTddCorpus(client, jsonText, { mode, topicsIndexJson });
    await client.query('COMMIT');
    inTransaction = false;
    // eslint-disable-next-line no-console
    console.log(`Imported ${imported} technical deep-dive questions (${mode}) from ${filePath}.`);
  } catch (error) {
    if (inTransaction) {
      try {
        await client.query('ROLLBACK');
      } catch {
        /* ignore rollback errors */
      }
    }
    throw error;
  } finally {
    await client.end();
  }
}

void main().catch((error: unknown) => {
  if (isMissingRelationError(error)) {
    // eslint-disable-next-line no-console
    console.error(
      'Technical Deep Dives tables are missing. Apply migrations first, then re-run import:\n' +
        '  npm run db:migration:run\n' +
        '  npm run db:import:tdd -- upsert questions.json\n',
    );
    process.exit(1);
    return;
  }
  // eslint-disable-next-line no-console
  console.error(error);
  process.exit(1);
});
