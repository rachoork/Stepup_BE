import { MigrationInterface, QueryRunner } from 'typeorm';

export class CreateEnrichedDsaQuestions1761450000000 implements MigrationInterface {
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS dsa_questions (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        external_id VARCHAR(255) UNIQUE NOT NULL,
        title VARCHAR(255) NOT NULL,
        difficulty VARCHAR(16) NOT NULL,
        problem_description TEXT NOT NULL DEFAULT '',
        input_description TEXT NOT NULL DEFAULT '',
        output_description TEXT NOT NULL DEFAULT '',
        constraints TEXT NOT NULL DEFAULT '',
        hints TEXT NOT NULL DEFAULT '',
        important_notes TEXT NOT NULL DEFAULT '',
        time_complexity VARCHAR(64) NULL,
        space_complexity VARCHAR(64) NULL,
        memory_complexity TEXT NULL
      );
    `);

    // If legacy columns exist, drop them to avoid mismatch with new importer.
    // Safe because DSA seed truncates and reloads the dataset.
    await queryRunner.query(`ALTER TABLE dsa_questions DROP COLUMN IF EXISTS topic;`);
    await queryRunner.query(`ALTER TABLE dsa_questions DROP COLUMN IF EXISTS platform;`);
    await queryRunner.query(`ALTER TABLE dsa_questions DROP COLUMN IF EXISTS question_number;`);
    await queryRunner.query(`ALTER TABLE dsa_questions DROP COLUMN IF EXISTS leetcode_url;`);
    await queryRunner.query(`ALTER TABLE dsa_questions DROP COLUMN IF EXISTS tags;`);

    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS dsa_patterns (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        name VARCHAR(128) UNIQUE NOT NULL
      );
    `);
    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS dsa_tags (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        name VARCHAR(128) UNIQUE NOT NULL
      );
    `);
    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS dsa_question_patterns (
        question_id UUID NOT NULL REFERENCES dsa_questions(id) ON DELETE CASCADE,
        pattern_id UUID NOT NULL REFERENCES dsa_patterns(id) ON DELETE CASCADE,
        PRIMARY KEY (question_id, pattern_id)
      );
    `);
    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS dsa_question_tags (
        question_id UUID NOT NULL REFERENCES dsa_questions(id) ON DELETE CASCADE,
        tag_id UUID NOT NULL REFERENCES dsa_tags(id) ON DELETE CASCADE,
        PRIMARY KEY (question_id, tag_id)
      );
    `);
    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS dsa_question_examples (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        question_id UUID NOT NULL REFERENCES dsa_questions(id) ON DELETE CASCADE,
        kind VARCHAR(16) NOT NULL DEFAULT 'sample',
        idx INT NOT NULL DEFAULT 1,
        content TEXT NOT NULL,
        UNIQUE (question_id, kind, idx)
      );
    `);
    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS dsa_question_test_cases (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        question_id UUID NOT NULL REFERENCES dsa_questions(id) ON DELETE CASCADE,
        idx INT NOT NULL,
        input TEXT NOT NULL,
        output TEXT NOT NULL,
        UNIQUE (question_id, idx)
      );
    `);

    await queryRunner.query(`DROP INDEX IF EXISTS idx_dsa_questions_topic_platform_difficulty;`);
    await queryRunner.query(
      `CREATE INDEX IF NOT EXISTS idx_dsa_questions_topic_platform_difficulty ON dsa_questions (difficulty);`,
    );
    await queryRunner.query(`CREATE INDEX IF NOT EXISTS idx_dsa_patterns_name ON dsa_patterns (name);`);
    await queryRunner.query(`CREATE INDEX IF NOT EXISTS idx_dsa_tags_name ON dsa_tags (name);`);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP TABLE IF EXISTS dsa_question_test_cases;`);
    await queryRunner.query(`DROP TABLE IF EXISTS dsa_question_examples;`);
    await queryRunner.query(`DROP TABLE IF EXISTS dsa_question_tags;`);
    await queryRunner.query(`DROP TABLE IF EXISTS dsa_question_patterns;`);
    await queryRunner.query(`DROP TABLE IF EXISTS dsa_tags;`);
    await queryRunner.query(`DROP TABLE IF EXISTS dsa_patterns;`);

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

