import { MigrationInterface, QueryRunner } from 'typeorm';

export class CreateSubmissionComments1761450004000 implements MigrationInterface {
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS submission_comments (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        submission_id UUID NOT NULL REFERENCES submissions(id) ON DELETE CASCADE,
        user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        author_user_id UUID NULL REFERENCES users(id) ON DELETE SET NULL,
        author_type VARCHAR(16) NOT NULL DEFAULT 'USER',
        comment TEXT NOT NULL,
        metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
        created_at TIMESTAMP NOT NULL DEFAULT NOW()
      );
    `);
    await queryRunner.query(`
      DO $$
      BEGIN
        IF NOT EXISTS (
          SELECT 1 FROM pg_constraint WHERE conname = 'chk_submission_comments_author_type'
        ) THEN
          ALTER TABLE submission_comments
          ADD CONSTRAINT chk_submission_comments_author_type
          CHECK (author_type IN ('USER', 'REVIEWER', 'AI', 'SYSTEM'));
        END IF;
      END $$;
    `);
    await queryRunner.query(`
      DO $$
      BEGIN
        IF NOT EXISTS (
          SELECT 1 FROM pg_constraint WHERE conname = 'chk_submission_comments_comment_not_blank'
        ) THEN
          ALTER TABLE submission_comments
          ADD CONSTRAINT chk_submission_comments_comment_not_blank
          CHECK (length(btrim(comment)) > 0);
        END IF;
      END $$;
    `);
    await queryRunner.query(`
      CREATE INDEX IF NOT EXISTS idx_submission_comments_submission_created
      ON submission_comments (submission_id, created_at DESC);
    `);
    await queryRunner.query(`
      CREATE INDEX IF NOT EXISTS idx_submission_comments_user_created
      ON submission_comments (user_id, created_at DESC);
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP INDEX IF EXISTS idx_submission_comments_user_created;`);
    await queryRunner.query(`DROP INDEX IF EXISTS idx_submission_comments_submission_created;`);
    await queryRunner.query(`ALTER TABLE submission_comments DROP CONSTRAINT IF EXISTS chk_submission_comments_comment_not_blank;`);
    await queryRunner.query(`ALTER TABLE submission_comments DROP CONSTRAINT IF EXISTS chk_submission_comments_author_type;`);
    await queryRunner.query(`DROP TABLE IF EXISTS submission_comments;`);
  }
}

