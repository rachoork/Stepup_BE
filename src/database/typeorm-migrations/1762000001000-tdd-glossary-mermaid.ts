import { MigrationInterface, QueryRunner } from 'typeorm';

export class TddGlossaryMermaid1762000001000 implements MigrationInterface {
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      ALTER TABLE tdd_questions
      ADD COLUMN IF NOT EXISTS mermaid_diagrams JSONB NOT NULL DEFAULT '{}'::jsonb
    `);

    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS tdd_glossary_terms (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        term VARCHAR(512) NOT NULL,
        description TEXT NOT NULL DEFAULT '',
        created_at TIMESTAMP NOT NULL DEFAULT NOW(),
        updated_at TIMESTAMP NOT NULL DEFAULT NOW(),
        UNIQUE (term)
      )
    `);

    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS tdd_question_topics (
        question_id UUID NOT NULL REFERENCES tdd_questions(id) ON DELETE CASCADE,
        term_id UUID NOT NULL REFERENCES tdd_glossary_terms(id) ON DELETE CASCADE,
        sort_order INT NOT NULL,
        PRIMARY KEY (question_id, term_id),
        UNIQUE (question_id, sort_order)
      )
    `);

    await queryRunner.query(
      `CREATE INDEX IF NOT EXISTS idx_tdd_question_topics_question ON tdd_question_topics (question_id)`,
    );
    await queryRunner.query(
      `CREATE INDEX IF NOT EXISTS idx_tdd_glossary_terms_term ON tdd_glossary_terms (term)`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP TABLE IF EXISTS tdd_question_topics`);
    await queryRunner.query(`DROP TABLE IF EXISTS tdd_glossary_terms`);
    await queryRunner.query(`ALTER TABLE tdd_questions DROP COLUMN IF EXISTS mermaid_diagrams`);
  }
}
