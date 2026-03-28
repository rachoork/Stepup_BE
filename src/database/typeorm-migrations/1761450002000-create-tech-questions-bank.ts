import { MigrationInterface, QueryRunner } from 'typeorm';

export class CreateTechQuestionsBank1761450002000 implements MigrationInterface {
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS tech_questions (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        external_id VARCHAR(255) UNIQUE NOT NULL,
        pattern VARCHAR(32) NOT NULL,
        difficulty VARCHAR(16) NOT NULL,
        title VARCHAR(255) NOT NULL,
        problem_statement TEXT NOT NULL DEFAULT '',
        schema_or_data_model TEXT NOT NULL DEFAULT '',
        input_or_task TEXT NOT NULL DEFAULT '',
        expected_output TEXT NOT NULL DEFAULT '',
        test_check TEXT NOT NULL DEFAULT '',
        source VARCHAR(64) NOT NULL DEFAULT 'admin_portal',
        metadata JSONB NOT NULL DEFAULT '{}'::jsonb
      );
    `);
    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS tech_tags (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        name VARCHAR(128) UNIQUE NOT NULL
      );
    `);
    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS tech_question_tags (
        question_id UUID NOT NULL REFERENCES tech_questions(id) ON DELETE CASCADE,
        tag_id UUID NOT NULL REFERENCES tech_tags(id) ON DELETE CASCADE,
        PRIMARY KEY (question_id, tag_id)
      );
    `);
    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS tech_question_constraints (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        question_id UUID NOT NULL REFERENCES tech_questions(id) ON DELETE CASCADE,
        idx INT NOT NULL,
        content TEXT NOT NULL,
        UNIQUE (question_id, idx)
      );
    `);
    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS tech_question_hints (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        question_id UUID NOT NULL REFERENCES tech_questions(id) ON DELETE CASCADE,
        idx INT NOT NULL,
        content TEXT NOT NULL,
        UNIQUE (question_id, idx)
      );
    `);
    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS tech_question_examples (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        question_id UUID NOT NULL REFERENCES tech_questions(id) ON DELETE CASCADE,
        idx INT NOT NULL,
        input TEXT NOT NULL DEFAULT '',
        output TEXT NOT NULL DEFAULT '',
        UNIQUE (question_id, idx)
      );
    `);
    await queryRunner.query(
      `CREATE INDEX IF NOT EXISTS idx_tech_questions_pattern_difficulty ON tech_questions (pattern, difficulty);`,
    );
    await queryRunner.query(`CREATE INDEX IF NOT EXISTS idx_tech_tags_name ON tech_tags (name);`);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP TABLE IF EXISTS tech_question_examples;`);
    await queryRunner.query(`DROP TABLE IF EXISTS tech_question_hints;`);
    await queryRunner.query(`DROP TABLE IF EXISTS tech_question_constraints;`);
    await queryRunner.query(`DROP TABLE IF EXISTS tech_question_tags;`);
    await queryRunner.query(`DROP TABLE IF EXISTS tech_tags;`);
    await queryRunner.query(`DROP TABLE IF EXISTS tech_questions;`);
  }
}

