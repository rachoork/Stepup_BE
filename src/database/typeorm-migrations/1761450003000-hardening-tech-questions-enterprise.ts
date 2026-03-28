import { MigrationInterface, QueryRunner } from 'typeorm';

export class HardeningTechQuestionsEnterprise1761450003000 implements MigrationInterface {
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`CREATE EXTENSION IF NOT EXISTS pg_trgm;`);
    await queryRunner.query(`ALTER TABLE tech_questions ADD COLUMN IF NOT EXISTS source_version VARCHAR(32) NOT NULL DEFAULT 'v1';`);
    await queryRunner.query(`ALTER TABLE tech_questions ADD COLUMN IF NOT EXISTS import_batch_id UUID NULL;`);
    await queryRunner.query(`ALTER TABLE tech_questions ADD COLUMN IF NOT EXISTS checksum VARCHAR(64) NULL;`);
    await queryRunner.query(`ALTER TABLE tech_questions ADD COLUMN IF NOT EXISTS created_by UUID NULL REFERENCES users(id) ON DELETE SET NULL;`);
    await queryRunner.query(`ALTER TABLE tech_questions ADD COLUMN IF NOT EXISTS updated_by UUID NULL REFERENCES users(id) ON DELETE SET NULL;`);
    await queryRunner.query(`ALTER TABLE tech_questions ADD COLUMN IF NOT EXISTS created_at TIMESTAMP NOT NULL DEFAULT NOW();`);
    await queryRunner.query(`ALTER TABLE tech_questions ADD COLUMN IF NOT EXISTS updated_at TIMESTAMP NOT NULL DEFAULT NOW();`);

    await queryRunner.query(`
      DO $$
      BEGIN
        IF NOT EXISTS (
          SELECT 1 FROM pg_constraint
          WHERE conname = 'chk_tech_questions_pattern'
        ) THEN
          ALTER TABLE tech_questions
          ADD CONSTRAINT chk_tech_questions_pattern
          CHECK (pattern IN ('SQL', 'NoSQL'));
        END IF;
      END $$;
    `);
    await queryRunner.query(`
      DO $$
      BEGIN
        IF NOT EXISTS (
          SELECT 1 FROM pg_constraint
          WHERE conname = 'chk_tech_questions_difficulty'
        ) THEN
          ALTER TABLE tech_questions
          ADD CONSTRAINT chk_tech_questions_difficulty
          CHECK (difficulty IN ('Easy', 'Medium', 'Hard+'));
        END IF;
      END $$;
    `);
    await queryRunner.query(`
      DO $$
      BEGIN
        IF NOT EXISTS (
          SELECT 1 FROM pg_constraint
          WHERE conname = 'chk_tech_questions_title_not_blank'
        ) THEN
          ALTER TABLE tech_questions
          ADD CONSTRAINT chk_tech_questions_title_not_blank
          CHECK (length(btrim(title)) > 0);
        END IF;
      END $$;
    `);
    await queryRunner.query(`
      DO $$
      BEGIN
        IF NOT EXISTS (
          SELECT 1 FROM pg_constraint
          WHERE conname = 'chk_tech_questions_external_id_format'
        ) THEN
          ALTER TABLE tech_questions
          ADD CONSTRAINT chk_tech_questions_external_id_format
          CHECK (external_id ~ '^[A-Za-z0-9._:-]+$');
        END IF;
      END $$;
    `);

    await queryRunner.query(`
      CREATE OR REPLACE FUNCTION trg_set_tech_questions_updated_at()
      RETURNS TRIGGER
      AS $$
      BEGIN
        NEW.updated_at = NOW();
        RETURN NEW;
      END;
      $$ LANGUAGE plpgsql;
    `);
    await queryRunner.query(`DROP TRIGGER IF EXISTS set_tech_questions_updated_at ON tech_questions;`);
    await queryRunner.query(`
      CREATE TRIGGER set_tech_questions_updated_at
      BEFORE UPDATE ON tech_questions
      FOR EACH ROW
      EXECUTE FUNCTION trg_set_tech_questions_updated_at();
    `);

    await queryRunner.query(`
      CREATE INDEX IF NOT EXISTS idx_tech_questions_pattern_difficulty_title
      ON tech_questions (pattern, difficulty, title);
    `);
    await queryRunner.query(`
      CREATE INDEX IF NOT EXISTS idx_tech_questions_import_batch
      ON tech_questions (import_batch_id);
    `);
    await queryRunner.query(`
      CREATE INDEX IF NOT EXISTS idx_tech_questions_title_trgm
      ON tech_questions USING GIN (title gin_trgm_ops);
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP INDEX IF EXISTS idx_tech_questions_title_trgm;`);
    await queryRunner.query(`DROP INDEX IF EXISTS idx_tech_questions_import_batch;`);
    await queryRunner.query(`DROP INDEX IF EXISTS idx_tech_questions_pattern_difficulty_title;`);
    await queryRunner.query(`DROP TRIGGER IF EXISTS set_tech_questions_updated_at ON tech_questions;`);
    await queryRunner.query(`DROP FUNCTION IF EXISTS trg_set_tech_questions_updated_at();`);
    await queryRunner.query(`ALTER TABLE tech_questions DROP CONSTRAINT IF EXISTS chk_tech_questions_external_id_format;`);
    await queryRunner.query(`ALTER TABLE tech_questions DROP CONSTRAINT IF EXISTS chk_tech_questions_title_not_blank;`);
    await queryRunner.query(`ALTER TABLE tech_questions DROP CONSTRAINT IF EXISTS chk_tech_questions_difficulty;`);
    await queryRunner.query(`ALTER TABLE tech_questions DROP CONSTRAINT IF EXISTS chk_tech_questions_pattern;`);
    await queryRunner.query(`ALTER TABLE tech_questions DROP COLUMN IF EXISTS updated_at;`);
    await queryRunner.query(`ALTER TABLE tech_questions DROP COLUMN IF EXISTS created_at;`);
    await queryRunner.query(`ALTER TABLE tech_questions DROP COLUMN IF EXISTS updated_by;`);
    await queryRunner.query(`ALTER TABLE tech_questions DROP COLUMN IF EXISTS created_by;`);
    await queryRunner.query(`ALTER TABLE tech_questions DROP COLUMN IF EXISTS checksum;`);
    await queryRunner.query(`ALTER TABLE tech_questions DROP COLUMN IF EXISTS import_batch_id;`);
    await queryRunner.query(`ALTER TABLE tech_questions DROP COLUMN IF EXISTS source_version;`);
  }
}

