import { MigrationInterface, QueryRunner } from 'typeorm';

export class FixEnrichedDsaColumns1761450001000 implements MigrationInterface {
  public async up(queryRunner: QueryRunner): Promise<void> {
    // If dsa_questions already existed, CREATE TABLE IF NOT EXISTS would not add new columns.
    // Ensure the enriched columns exist so the CSV importer can insert.
    await queryRunner.query(`ALTER TABLE dsa_questions ADD COLUMN IF NOT EXISTS title VARCHAR(255);`);
    await queryRunner.query(`ALTER TABLE dsa_questions ADD COLUMN IF NOT EXISTS difficulty VARCHAR(16);`);
    await queryRunner.query(
      `ALTER TABLE dsa_questions ADD COLUMN IF NOT EXISTS problem_description TEXT NOT NULL DEFAULT '';`,
    );
    await queryRunner.query(
      `ALTER TABLE dsa_questions ADD COLUMN IF NOT EXISTS input_description TEXT NOT NULL DEFAULT '';`,
    );
    await queryRunner.query(
      `ALTER TABLE dsa_questions ADD COLUMN IF NOT EXISTS output_description TEXT NOT NULL DEFAULT '';`,
    );
    await queryRunner.query(`ALTER TABLE dsa_questions ADD COLUMN IF NOT EXISTS constraints TEXT NOT NULL DEFAULT '';`);
    await queryRunner.query(`ALTER TABLE dsa_questions ADD COLUMN IF NOT EXISTS hints TEXT NOT NULL DEFAULT '';`);
    await queryRunner.query(
      `ALTER TABLE dsa_questions ADD COLUMN IF NOT EXISTS important_notes TEXT NOT NULL DEFAULT '';`,
    );
    await queryRunner.query(`ALTER TABLE dsa_questions ADD COLUMN IF NOT EXISTS time_complexity VARCHAR(64) NULL;`);
    await queryRunner.query(`ALTER TABLE dsa_questions ADD COLUMN IF NOT EXISTS space_complexity VARCHAR(64) NULL;`);
    await queryRunner.query(`ALTER TABLE dsa_questions ADD COLUMN IF NOT EXISTS memory_complexity TEXT NULL;`);

    // Legacy columns are not used anymore.
    await queryRunner.query(`ALTER TABLE dsa_questions DROP COLUMN IF EXISTS topic;`);
    await queryRunner.query(`ALTER TABLE dsa_questions DROP COLUMN IF EXISTS platform;`);
    await queryRunner.query(`ALTER TABLE dsa_questions DROP COLUMN IF EXISTS question_number;`);
    await queryRunner.query(`ALTER TABLE dsa_questions DROP COLUMN IF EXISTS leetcode_url;`);
    await queryRunner.query(`ALTER TABLE dsa_questions DROP COLUMN IF EXISTS tags;`);

    // Backfill title/difficulty from old columns if they existed under different names (best-effort).
    // If already present, these no-op.
    await queryRunner.query(`UPDATE dsa_questions SET title = COALESCE(title, '') WHERE title IS NULL;`);
    await queryRunner.query(`UPDATE dsa_questions SET difficulty = COALESCE(difficulty, 'Medium') WHERE difficulty IS NULL;`);

    // Ensure constraints expected by seed (NOT NULL) won't fail due to existing NULLs.
    await queryRunner.query(`ALTER TABLE dsa_questions ALTER COLUMN title SET NOT NULL;`);
    await queryRunner.query(`ALTER TABLE dsa_questions ALTER COLUMN difficulty SET NOT NULL;`);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    // Best-effort rollback (keep base table).
    await queryRunner.query(`ALTER TABLE dsa_questions DROP COLUMN IF EXISTS problem_description;`);
    await queryRunner.query(`ALTER TABLE dsa_questions DROP COLUMN IF EXISTS input_description;`);
    await queryRunner.query(`ALTER TABLE dsa_questions DROP COLUMN IF EXISTS output_description;`);
    await queryRunner.query(`ALTER TABLE dsa_questions DROP COLUMN IF EXISTS constraints;`);
    await queryRunner.query(`ALTER TABLE dsa_questions DROP COLUMN IF EXISTS hints;`);
    await queryRunner.query(`ALTER TABLE dsa_questions DROP COLUMN IF EXISTS important_notes;`);
    await queryRunner.query(`ALTER TABLE dsa_questions DROP COLUMN IF EXISTS time_complexity;`);
    await queryRunner.query(`ALTER TABLE dsa_questions DROP COLUMN IF EXISTS space_complexity;`);
    await queryRunner.query(`ALTER TABLE dsa_questions DROP COLUMN IF EXISTS memory_complexity;`);
  }
}

