import { MigrationInterface, QueryRunner } from 'typeorm';

export class CreateTechnicalDeepDives1761450005000 implements MigrationInterface {
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`CREATE EXTENSION IF NOT EXISTS pg_trgm;`);
    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS tdd_content_bundles (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        slug VARCHAR(128) UNIQUE NOT NULL,
        platform JSONB NOT NULL DEFAULT '{}'::jsonb,
        architecture JSONB NOT NULL DEFAULT '{}'::jsonb,
        frontend_schema JSONB NOT NULL DEFAULT '{}'::jsonb,
        mongodb_schema JSONB NOT NULL DEFAULT '{}'::jsonb,
        postgres_schema JSONB NOT NULL DEFAULT '{}'::jsonb,
        api_design JSONB NOT NULL DEFAULT '{}'::jsonb,
        learning_system JSONB NOT NULL DEFAULT '{}'::jsonb,
        created_at TIMESTAMP NOT NULL DEFAULT NOW(),
        updated_at TIMESTAMP NOT NULL DEFAULT NOW()
      );
    `);

    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS tdd_questions (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        external_id VARCHAR(64) UNIQUE NOT NULL,
        pattern VARCHAR(128) NOT NULL DEFAULT '',
        difficulty VARCHAR(32) NOT NULL DEFAULT '',
        role VARCHAR(128) NOT NULL DEFAULT '',
        question_type VARCHAR(64) NOT NULL DEFAULT '',
        title VARCHAR(512) NOT NULL,
        question_description TEXT NOT NULL DEFAULT '',
        input TEXT NOT NULL DEFAULT '',
        output TEXT NOT NULL DEFAULT '',
        test_check TEXT NOT NULL DEFAULT '',
        answer_short TEXT NOT NULL DEFAULT '',
        answer_detailed TEXT NOT NULL DEFAULT '',
        answer_deep_dive JSONB NOT NULL DEFAULT '{}'::jsonb,
        mock_interview JSONB NOT NULL DEFAULT '{}'::jsonb,
        ui_metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
        source_version VARCHAR(32) NOT NULL DEFAULT 'v1',
        import_batch_id UUID NULL,
        checksum VARCHAR(64) NULL,
        created_at TIMESTAMP NOT NULL DEFAULT NOW(),
        updated_at TIMESTAMP NOT NULL DEFAULT NOW()
      );
    `);

    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS tdd_tags (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        name VARCHAR(256) UNIQUE NOT NULL
      );
    `);

    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS tdd_question_tags (
        question_id UUID NOT NULL REFERENCES tdd_questions(id) ON DELETE CASCADE,
        tag_id UUID NOT NULL REFERENCES tdd_tags(id) ON DELETE CASCADE,
        PRIMARY KEY (question_id, tag_id)
      );
    `);

    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS tdd_question_constraints (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        question_id UUID NOT NULL REFERENCES tdd_questions(id) ON DELETE CASCADE,
        idx INT NOT NULL,
        content TEXT NOT NULL,
        UNIQUE (question_id, idx)
      );
    `);

    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS tdd_question_hints (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        question_id UUID NOT NULL REFERENCES tdd_questions(id) ON DELETE CASCADE,
        idx INT NOT NULL,
        content TEXT NOT NULL,
        UNIQUE (question_id, idx)
      );
    `);

    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS tdd_question_sample_examples (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        question_id UUID NOT NULL REFERENCES tdd_questions(id) ON DELETE CASCADE,
        idx INT NOT NULL,
        input TEXT NOT NULL DEFAULT '',
        output TEXT NOT NULL DEFAULT '',
        UNIQUE (question_id, idx)
      );
    `);

    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS tdd_question_follow_ups (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        question_id UUID NOT NULL REFERENCES tdd_questions(id) ON DELETE CASCADE,
        idx INT NOT NULL,
        content TEXT NOT NULL,
        UNIQUE (question_id, idx)
      );
    `);

    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS tdd_question_common_mistakes (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        question_id UUID NOT NULL REFERENCES tdd_questions(id) ON DELETE CASCADE,
        idx INT NOT NULL,
        content TEXT NOT NULL,
        UNIQUE (question_id, idx)
      );
    `);

    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS tdd_question_evaluation_criteria (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        question_id UUID NOT NULL REFERENCES tdd_questions(id) ON DELETE CASCADE,
        idx INT NOT NULL,
        content TEXT NOT NULL,
        UNIQUE (question_id, idx)
      );
    `);

    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS tdd_question_related (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        question_id UUID NOT NULL REFERENCES tdd_questions(id) ON DELETE CASCADE,
        related_external_id VARCHAR(64) NOT NULL,
        idx INT NOT NULL DEFAULT 0,
        UNIQUE (question_id, related_external_id)
      );
    `);

    await queryRunner.query(
      `CREATE INDEX IF NOT EXISTS idx_tdd_questions_pattern_difficulty ON tdd_questions (pattern, difficulty);`,
    );
    await queryRunner.query(
      `CREATE INDEX IF NOT EXISTS idx_tdd_questions_title_trgm ON tdd_questions USING GIN (title gin_trgm_ops);`,
    );
    await queryRunner.query(`CREATE INDEX IF NOT EXISTS idx_tdd_tags_name ON tdd_tags (name);`);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP TABLE IF EXISTS tdd_question_related;`);
    await queryRunner.query(`DROP TABLE IF EXISTS tdd_question_evaluation_criteria;`);
    await queryRunner.query(`DROP TABLE IF EXISTS tdd_question_common_mistakes;`);
    await queryRunner.query(`DROP TABLE IF EXISTS tdd_question_follow_ups;`);
    await queryRunner.query(`DROP TABLE IF EXISTS tdd_question_sample_examples;`);
    await queryRunner.query(`DROP TABLE IF EXISTS tdd_question_hints;`);
    await queryRunner.query(`DROP TABLE IF EXISTS tdd_question_constraints;`);
    await queryRunner.query(`DROP TABLE IF EXISTS tdd_question_tags;`);
    await queryRunner.query(`DROP TABLE IF EXISTS tdd_tags;`);
    await queryRunner.query(`DROP TABLE IF EXISTS tdd_questions;`);
    await queryRunner.query(`DROP TABLE IF EXISTS tdd_content_bundles;`);
  }
}
