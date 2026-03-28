CREATE TABLE IF NOT EXISTS users (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  email VARCHAR(255) UNIQUE NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS user_roles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  role VARCHAR(64) NOT NULL,
  UNIQUE (user_id, role)
);

CREATE TABLE IF NOT EXISTS questions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  external_id VARCHAR(255) UNIQUE NOT NULL,
  title VARCHAR(255) NOT NULL,
  category VARCHAR(16) NOT NULL,
  difficulty VARCHAR(16) NOT NULL,
  config JSONB NOT NULL
);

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

CREATE TABLE IF NOT EXISTS dsa_patterns (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name VARCHAR(128) UNIQUE NOT NULL
);

CREATE TABLE IF NOT EXISTS dsa_tags (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name VARCHAR(128) UNIQUE NOT NULL
);

CREATE TABLE IF NOT EXISTS dsa_question_patterns (
  question_id UUID NOT NULL REFERENCES dsa_questions(id) ON DELETE CASCADE,
  pattern_id UUID NOT NULL REFERENCES dsa_patterns(id) ON DELETE CASCADE,
  PRIMARY KEY (question_id, pattern_id)
);

CREATE TABLE IF NOT EXISTS dsa_question_tags (
  question_id UUID NOT NULL REFERENCES dsa_questions(id) ON DELETE CASCADE,
  tag_id UUID NOT NULL REFERENCES dsa_tags(id) ON DELETE CASCADE,
  PRIMARY KEY (question_id, tag_id)
);

CREATE TABLE IF NOT EXISTS dsa_question_examples (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  question_id UUID NOT NULL REFERENCES dsa_questions(id) ON DELETE CASCADE,
  kind VARCHAR(16) NOT NULL DEFAULT 'sample',
  idx INT NOT NULL DEFAULT 1,
  content TEXT NOT NULL,
  UNIQUE (question_id, kind, idx)
);

CREATE TABLE IF NOT EXISTS dsa_question_test_cases (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  question_id UUID NOT NULL REFERENCES dsa_questions(id) ON DELETE CASCADE,
  idx INT NOT NULL,
  input TEXT NOT NULL,
  output TEXT NOT NULL,
  UNIQUE (question_id, idx)
);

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
  source_version VARCHAR(32) NOT NULL DEFAULT 'v1',
  import_batch_id UUID NULL,
  checksum VARCHAR(64) NULL,
  created_by UUID NULL REFERENCES users(id) ON DELETE SET NULL,
  updated_by UUID NULL REFERENCES users(id) ON DELETE SET NULL,
  created_at TIMESTAMP NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMP NOT NULL DEFAULT NOW(),
  metadata JSONB NOT NULL DEFAULT '{}'::jsonb
);

CREATE TABLE IF NOT EXISTS tech_tags (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name VARCHAR(128) UNIQUE NOT NULL
);

CREATE TABLE IF NOT EXISTS tech_question_tags (
  question_id UUID NOT NULL REFERENCES tech_questions(id) ON DELETE CASCADE,
  tag_id UUID NOT NULL REFERENCES tech_tags(id) ON DELETE CASCADE,
  PRIMARY KEY (question_id, tag_id)
);

CREATE TABLE IF NOT EXISTS tech_question_constraints (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  question_id UUID NOT NULL REFERENCES tech_questions(id) ON DELETE CASCADE,
  idx INT NOT NULL,
  content TEXT NOT NULL,
  UNIQUE (question_id, idx)
);

CREATE TABLE IF NOT EXISTS tech_question_hints (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  question_id UUID NOT NULL REFERENCES tech_questions(id) ON DELETE CASCADE,
  idx INT NOT NULL,
  content TEXT NOT NULL,
  UNIQUE (question_id, idx)
);

CREATE TABLE IF NOT EXISTS tech_question_examples (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  question_id UUID NOT NULL REFERENCES tech_questions(id) ON DELETE CASCADE,
  idx INT NOT NULL,
  input TEXT NOT NULL DEFAULT '',
  output TEXT NOT NULL DEFAULT '',
  UNIQUE (question_id, idx)
);

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'chk_tech_questions_pattern'
  ) THEN
    ALTER TABLE tech_questions
      ADD CONSTRAINT chk_tech_questions_pattern
      CHECK (pattern IN ('SQL', 'NoSQL'));
  END IF;
END $$;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'chk_tech_questions_difficulty'
  ) THEN
    ALTER TABLE tech_questions
      ADD CONSTRAINT chk_tech_questions_difficulty
      CHECK (difficulty IN ('Easy', 'Medium', 'Hard+'));
  END IF;
END $$;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'chk_tech_questions_title_not_blank'
  ) THEN
    ALTER TABLE tech_questions
      ADD CONSTRAINT chk_tech_questions_title_not_blank
      CHECK (length(btrim(title)) > 0);
  END IF;
END $$;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'chk_tech_questions_external_id_format'
  ) THEN
    ALTER TABLE tech_questions
      ADD CONSTRAINT chk_tech_questions_external_id_format
      CHECK (external_id ~ '^[A-Za-z0-9._:-]+$');
  END IF;
END $$;

CREATE TABLE IF NOT EXISTS workspace_answers (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  question_id VARCHAR(255) NOT NULL REFERENCES questions(external_id) ON DELETE CASCADE,
  category VARCHAR(16) NOT NULL,
  answers JSONB NOT NULL,
  updated_at TIMESTAMP NOT NULL DEFAULT NOW(),
  UNIQUE (user_id, question_id)
);

CREATE TABLE IF NOT EXISTS submissions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  question_id VARCHAR(255) NOT NULL REFERENCES questions(external_id) ON DELETE CASCADE,
  answers JSONB NOT NULL,
  score INT NOT NULL,
  validation_summary JSONB NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT NOW()
);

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

CREATE TABLE IF NOT EXISTS dsa_progress (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  question_id VARCHAR(255) NOT NULL,
  completed BOOLEAN NOT NULL DEFAULT FALSE,
  status VARCHAR(32) NOT NULL DEFAULT 'NOT_STARTED',
  notes TEXT NOT NULL DEFAULT '',
  updated_at TIMESTAMP NOT NULL DEFAULT NOW(),
  UNIQUE (user_id, question_id)
);

CREATE TABLE IF NOT EXISTS user_settings (
  user_id UUID PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  theme VARCHAR(16) NOT NULL DEFAULT 'light',
  api_key TEXT NULL,
  model VARCHAR(255) NOT NULL DEFAULT 'google/gemini-2.0-flash-001',
  custom_model VARCHAR(255) NULL,
  use_custom_model BOOLEAN NOT NULL DEFAULT FALSE,
  ai_provider VARCHAR(64) NOT NULL DEFAULT 'openrouter',
  target_level VARCHAR(64) NOT NULL DEFAULT 'Senior'
);

CREATE TABLE IF NOT EXISTS user_streaks (
  user_id UUID PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  current_streak INT NOT NULL DEFAULT 0,
  longest_streak INT NOT NULL DEFAULT 0,
  total_sessions INT NOT NULL DEFAULT 0,
  last_practice_date DATE NULL
);

CREATE TABLE IF NOT EXISTS admin_audit_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  admin_user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  admin_email VARCHAR(255) NOT NULL,
  endpoint VARCHAR(255) NOT NULL,
  metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMP NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS code_snapshots (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  question_id VARCHAR(255) NOT NULL,
  language VARCHAR(32) NOT NULL,
  code TEXT NOT NULL,
  metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
  updated_at TIMESTAMP NOT NULL DEFAULT NOW(),
  UNIQUE (user_id, question_id, language)
);

CREATE TABLE IF NOT EXISTS code_runs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  question_id VARCHAR(255) NOT NULL,
  language VARCHAR(32) NOT NULL,
  source_code TEXT NOT NULL,
  stdin TEXT NULL,
  status VARCHAR(32) NOT NULL DEFAULT 'queued',
  stdout TEXT NULL,
  stderr TEXT NULL,
  compile_output TEXT NULL,
  time_ms INT NULL,
  memory_kb INT NULL,
  provider VARCHAR(64) NOT NULL DEFAULT 'mock',
  provider_run_id VARCHAR(255) NULL,
  error_message TEXT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMP NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS code_run_configs (
  user_id UUID PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  preferred_language VARCHAR(32) NULL,
  editor_theme VARCHAR(32) NULL,
  font_size INT NULL,
  tab_size INT NULL,
  additional JSONB NOT NULL DEFAULT '{}'::jsonb,
  updated_at TIMESTAMP NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS judge0_languages (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  language VARCHAR(64) UNIQUE NOT NULL,
  language_id INT UNIQUE NOT NULL
);

INSERT INTO judge0_languages (language, language_id)
VALUES
  ('Python 3', 71),
  ('Java', 62),
  ('C++', 54),
  ('JavaScript', 63),
  ('Ruby', 40),
  ('Rust', 41),
  ('Go', 22),
  ('PHP', 34),
  ('Kotlin', 27),
  ('Swift', 44)
ON CONFLICT (language) DO UPDATE SET
  language_id = EXCLUDED.language_id;

CREATE EXTENSION IF NOT EXISTS pg_trgm;

CREATE OR REPLACE FUNCTION trg_set_tech_questions_updated_at()
RETURNS TRIGGER
AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS set_tech_questions_updated_at ON tech_questions;
CREATE TRIGGER set_tech_questions_updated_at
BEFORE UPDATE ON tech_questions
FOR EACH ROW
EXECUTE FUNCTION trg_set_tech_questions_updated_at();

CREATE TABLE IF NOT EXISTS ai_question_exposures (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  question_id VARCHAR(255) NOT NULL REFERENCES questions(external_id) ON DELETE CASCADE,
  created_at TIMESTAMP NOT NULL DEFAULT NOW(),
  UNIQUE (user_id, question_id)
);

CREATE INDEX IF NOT EXISTS idx_submissions_user_question_created
  ON submissions (user_id, question_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_submission_comments_submission_created
  ON submission_comments (submission_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_submission_comments_user_created
  ON submission_comments (user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_questions_category_difficulty
  ON questions (category, difficulty);
CREATE UNIQUE INDEX IF NOT EXISTS idx_questions_external_id_unique
  ON questions (external_id);
CREATE INDEX IF NOT EXISTS idx_dsa_questions_topic_platform_difficulty
  ON dsa_questions (difficulty);
CREATE INDEX IF NOT EXISTS idx_dsa_patterns_name ON dsa_patterns (name);
CREATE INDEX IF NOT EXISTS idx_dsa_tags_name ON dsa_tags (name);
CREATE INDEX IF NOT EXISTS idx_tech_questions_pattern_difficulty
  ON tech_questions (pattern, difficulty);
CREATE INDEX IF NOT EXISTS idx_tech_questions_pattern_difficulty_title
  ON tech_questions (pattern, difficulty, title);
CREATE INDEX IF NOT EXISTS idx_tech_questions_import_batch
  ON tech_questions (import_batch_id);
CREATE INDEX IF NOT EXISTS idx_tech_questions_title_trgm
  ON tech_questions USING GIN (title gin_trgm_ops);
CREATE INDEX IF NOT EXISTS idx_tech_tags_name ON tech_tags (name);
CREATE INDEX IF NOT EXISTS idx_admin_audit_logs_created_endpoint
  ON admin_audit_logs (created_at DESC, endpoint);
CREATE INDEX IF NOT EXISTS idx_code_runs_user_created
  ON code_runs (user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_code_runs_question_created
  ON code_runs (question_id, created_at DESC);

-- Technical Deep Dives (system design / architecture / trading-style bank from JSON corpus)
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
  mermaid_diagrams JSONB NOT NULL DEFAULT '{}'::jsonb,
  source_version VARCHAR(32) NOT NULL DEFAULT 'v1',
  import_batch_id UUID NULL,
  checksum VARCHAR(64) NULL,
  created_at TIMESTAMP NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMP NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS tdd_glossary_terms (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  term VARCHAR(512) NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMP NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMP NOT NULL DEFAULT NOW(),
  UNIQUE (term)
);

CREATE TABLE IF NOT EXISTS tdd_question_topics (
  question_id UUID NOT NULL REFERENCES tdd_questions(id) ON DELETE CASCADE,
  term_id UUID NOT NULL REFERENCES tdd_glossary_terms(id) ON DELETE CASCADE,
  sort_order INT NOT NULL,
  PRIMARY KEY (question_id, term_id),
  UNIQUE (question_id, sort_order)
);

CREATE INDEX IF NOT EXISTS idx_tdd_question_topics_question ON tdd_question_topics (question_id);
CREATE INDEX IF NOT EXISTS idx_tdd_glossary_terms_term ON tdd_glossary_terms (term);

CREATE TABLE IF NOT EXISTS tdd_tags (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name VARCHAR(256) UNIQUE NOT NULL
);

CREATE TABLE IF NOT EXISTS tdd_question_tags (
  question_id UUID NOT NULL REFERENCES tdd_questions(id) ON DELETE CASCADE,
  tag_id UUID NOT NULL REFERENCES tdd_tags(id) ON DELETE CASCADE,
  PRIMARY KEY (question_id, tag_id)
);

CREATE TABLE IF NOT EXISTS tdd_question_constraints (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  question_id UUID NOT NULL REFERENCES tdd_questions(id) ON DELETE CASCADE,
  idx INT NOT NULL,
  content TEXT NOT NULL,
  UNIQUE (question_id, idx)
);

CREATE TABLE IF NOT EXISTS tdd_question_hints (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  question_id UUID NOT NULL REFERENCES tdd_questions(id) ON DELETE CASCADE,
  idx INT NOT NULL,
  content TEXT NOT NULL,
  UNIQUE (question_id, idx)
);

CREATE TABLE IF NOT EXISTS tdd_question_sample_examples (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  question_id UUID NOT NULL REFERENCES tdd_questions(id) ON DELETE CASCADE,
  idx INT NOT NULL,
  input TEXT NOT NULL DEFAULT '',
  output TEXT NOT NULL DEFAULT '',
  UNIQUE (question_id, idx)
);

CREATE TABLE IF NOT EXISTS tdd_question_follow_ups (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  question_id UUID NOT NULL REFERENCES tdd_questions(id) ON DELETE CASCADE,
  idx INT NOT NULL,
  content TEXT NOT NULL,
  UNIQUE (question_id, idx)
);

CREATE TABLE IF NOT EXISTS tdd_question_common_mistakes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  question_id UUID NOT NULL REFERENCES tdd_questions(id) ON DELETE CASCADE,
  idx INT NOT NULL,
  content TEXT NOT NULL,
  UNIQUE (question_id, idx)
);

CREATE TABLE IF NOT EXISTS tdd_question_evaluation_criteria (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  question_id UUID NOT NULL REFERENCES tdd_questions(id) ON DELETE CASCADE,
  idx INT NOT NULL,
  content TEXT NOT NULL,
  UNIQUE (question_id, idx)
);

CREATE TABLE IF NOT EXISTS tdd_question_related (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  question_id UUID NOT NULL REFERENCES tdd_questions(id) ON DELETE CASCADE,
  related_external_id VARCHAR(64) NOT NULL,
  idx INT NOT NULL DEFAULT 0,
  UNIQUE (question_id, related_external_id)
);

CREATE INDEX IF NOT EXISTS idx_tdd_questions_pattern_difficulty ON tdd_questions (pattern, difficulty);
CREATE INDEX IF NOT EXISTS idx_tdd_questions_title_trgm ON tdd_questions USING GIN (title gin_trgm_ops);
CREATE INDEX IF NOT EXISTS idx_tdd_tags_name ON tdd_tags (name);
