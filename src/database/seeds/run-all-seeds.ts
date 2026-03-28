import 'dotenv/config';
import { Client } from 'pg';

import { parseQuestionDoc } from './parse-question-doc';
import { seedDesignQuestions } from './seed-design-questions';
import { seedDsaQuestions } from './seed-dsa-questions';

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
    const { designQuestions, dsaQuestions } = parseQuestionDoc();
    await client.query('BEGIN');
    const designCount = await seedDesignQuestions(client, designQuestions);
    const dsaCount = await seedDsaQuestions(client, dsaQuestions);
    await client.query('COMMIT');

    console.log(
      `Seeding complete. Upserted ${designCount} design questions and ${dsaCount} DSA questions.`,
    );
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    await client.end();
  }
}

void run();
