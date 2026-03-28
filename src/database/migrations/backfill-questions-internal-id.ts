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

    const currentIdTypeResult = await client.query<{ data_type: string }>(
      `
      SELECT data_type
      FROM information_schema.columns
      WHERE table_name = 'questions'
        AND column_name = 'id'
      `,
    );
    const currentIdType = currentIdTypeResult.rows[0]?.data_type;

    await client.query(`
      ALTER TABLE questions
      ADD COLUMN IF NOT EXISTS internal_id UUID
    `);

    const internalBackfill = await client.query(`
      UPDATE questions
      SET internal_id = gen_random_uuid()
      WHERE internal_id IS NULL
    `);

    await client.query(`
      ALTER TABLE questions
      ADD COLUMN IF NOT EXISTS external_id VARCHAR(255)
    `);

    const externalBackfill = await client.query(`
      UPDATE questions
      SET external_id = id
      WHERE external_id IS NULL
        AND id IS NOT NULL
    `);

    await client.query(`
      ALTER TABLE questions
      ALTER COLUMN internal_id SET DEFAULT gen_random_uuid()
    `);

    await client.query(`
      ALTER TABLE questions
      ALTER COLUMN external_id SET NOT NULL
    `);

    await client.query(`
      CREATE UNIQUE INDEX IF NOT EXISTS idx_questions_internal_id_unique
      ON questions (internal_id)
    `);
    await client.query(`
      CREATE UNIQUE INDEX IF NOT EXISTS idx_questions_external_id_unique
      ON questions (external_id)
    `);

    // Move FKs to external_id so question_id VARCHAR relations remain compatible with existing API.
    await client.query(`
      ALTER TABLE workspace_answers
      DROP CONSTRAINT IF EXISTS workspace_answers_question_id_fkey
    `);
    await client.query(`
      ALTER TABLE submissions
      DROP CONSTRAINT IF EXISTS submissions_question_id_fkey
    `);

    if (currentIdType !== 'uuid') {
      await client.query(`
        ALTER TABLE questions
        DROP CONSTRAINT IF EXISTS questions_pkey
      `);
      await client.query(`
        ALTER TABLE questions
        DROP COLUMN IF EXISTS id
      `);
      await client.query(`
        ALTER TABLE questions
        RENAME COLUMN internal_id TO id
      `);
      await client.query(`
        ALTER TABLE questions
        ADD CONSTRAINT questions_pkey PRIMARY KEY (id)
      `);
      await client.query(`
        ALTER TABLE questions
        ALTER COLUMN id SET DEFAULT gen_random_uuid()
      `);
      await client.query(`
        ALTER TABLE questions
        ALTER COLUMN id SET NOT NULL
      `);
    } else {
      // If already swapped earlier, keep `id` as UUID and remove helper column.
      await client.query(`
        ALTER TABLE questions
        DROP COLUMN IF EXISTS internal_id
      `);
    }

    await client.query(`
      ALTER TABLE workspace_answers
      ADD CONSTRAINT workspace_answers_question_id_fkey
      FOREIGN KEY (question_id) REFERENCES questions(external_id) ON DELETE CASCADE
    `);
    await client.query(`
      ALTER TABLE submissions
      ADD CONSTRAINT submissions_question_id_fkey
      FOREIGN KEY (question_id) REFERENCES questions(external_id) ON DELETE CASCADE
    `);

    await client.query(`
      CREATE TABLE IF NOT EXISTS ai_question_exposures (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        question_id VARCHAR(255) NOT NULL REFERENCES questions(external_id) ON DELETE CASCADE,
        created_at TIMESTAMP NOT NULL DEFAULT NOW(),
        UNIQUE (user_id, question_id)
      )
    `);

    await client.query('COMMIT');
    console.log(
      `questions id/external_id migration complete. Internal UUID backfill: ${
        internalBackfill.rowCount ?? 0
      }, external_id backfill: ${externalBackfill.rowCount ?? 0}.`,
    );
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    await client.end();
  }
}

void run();
