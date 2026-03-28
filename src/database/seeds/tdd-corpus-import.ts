import { createHash, randomUUID } from 'crypto';
import type { Client } from 'pg';

const DEFAULT_SLUG = 'faang-platform-v1';

interface TddRoot {
  platform?: Record<string, unknown>;
  architecture?: Record<string, unknown>;
  frontend_schema?: Record<string, unknown>;
  mongodb_schema?: Record<string, unknown>;
  postgres_schema?: Record<string, unknown>;
  api_design?: Record<string, unknown>;
  learning_system?: Record<string, unknown>;
  questions?: unknown[];
}

function str(v: unknown): string {
  return String(v ?? '').trim();
}

function strArr(v: unknown): string[] {
  return Array.isArray(v) ? v.map((x) => String(x)) : [];
}

export function parseTddCorpus(jsonText: string): { questionCount: number; hasBundle: boolean } {
  const root = JSON.parse(jsonText) as TddRoot;
  const questions = Array.isArray(root.questions) ? root.questions : [];
  const hasBundle = Boolean(
    root.platform ||
      root.architecture ||
      root.frontend_schema ||
      root.mongodb_schema ||
      root.postgres_schema ||
      root.api_design ||
      root.learning_system,
  );
  return { questionCount: questions.length, hasBundle };
}

async function upsertBundle(client: Client, root: TddRoot, slug: string): Promise<void> {
  await client.query(
    `
    INSERT INTO tdd_content_bundles (
      slug, platform, architecture, frontend_schema, mongodb_schema, postgres_schema, api_design, learning_system
    )
    VALUES ($1, $2::jsonb, $3::jsonb, $4::jsonb, $5::jsonb, $6::jsonb, $7::jsonb, $8::jsonb)
    ON CONFLICT (slug) DO UPDATE SET
      platform = EXCLUDED.platform,
      architecture = EXCLUDED.architecture,
      frontend_schema = EXCLUDED.frontend_schema,
      mongodb_schema = EXCLUDED.mongodb_schema,
      postgres_schema = EXCLUDED.postgres_schema,
      api_design = EXCLUDED.api_design,
      learning_system = EXCLUDED.learning_system,
      updated_at = NOW()
    `,
    [
      slug,
      JSON.stringify(root.platform ?? {}),
      JSON.stringify(root.architecture ?? {}),
      JSON.stringify(root.frontend_schema ?? {}),
      JSON.stringify(root.mongodb_schema ?? {}),
      JSON.stringify(root.postgres_schema ?? {}),
      JSON.stringify(root.api_design ?? {}),
      JSON.stringify(root.learning_system ?? {}),
    ],
  );
}

async function replaceAllTdd(client: Client): Promise<void> {
  await client.query(`
    TRUNCATE
      tdd_question_topics,
      tdd_question_related,
      tdd_question_evaluation_criteria,
      tdd_question_common_mistakes,
      tdd_question_follow_ups,
      tdd_question_sample_examples,
      tdd_question_hints,
      tdd_question_constraints,
      tdd_question_tags,
      tdd_tags,
      tdd_questions,
      tdd_glossary_terms,
      tdd_content_bundles
    RESTART IDENTITY CASCADE
  `);
}

function conceptTopicStrings(q: Record<string, unknown>): string[] {
  const fromConcept = strArr(q.concept_topics);
  if (fromConcept.length > 0) {
    return fromConcept;
  }
  return strArr(q.topics);
}

function dedupeTopicTerms(terms: string[]): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const t of terms) {
    const k = t.trim();
    if (!k || seen.has(k)) {
      continue;
    }
    seen.add(k);
    out.push(k);
  }
  return out;
}

async function upsertGlossaryFromTopicsIndex(client: Client, jsonText: string): Promise<void> {
  const root = JSON.parse(jsonText) as { topics?: Array<{ term?: unknown; description?: unknown }> };
  const topics = Array.isArray(root.topics) ? root.topics : [];
  for (const t of topics) {
    const term = str(t?.term);
    if (!term) {
      continue;
    }
    const description = str(t?.description);
    await client.query(
      `
      INSERT INTO tdd_glossary_terms (term, description)
      VALUES ($1, $2)
      ON CONFLICT (term) DO UPDATE SET
        description = CASE
          WHEN length(trim(EXCLUDED.description)) > 0 THEN EXCLUDED.description
          ELSE tdd_glossary_terms.description
        END,
        updated_at = NOW()
      `,
      [term.slice(0, 512), description],
    );
  }
}

/** In-memory term → id map refreshed from DB; avoids one round-trip per topic per question. */
class GlossaryTermIdCache {
  private readonly map = new Map<string, string>();

  public async refresh(client: Client): Promise<void> {
    this.map.clear();
    const res = await client.query<{ id: string; term: string }>(`SELECT id, term FROM tdd_glossary_terms`);
    for (const row of res.rows) {
      this.map.set(row.term, row.id);
    }
  }

  public async getOrCreateId(client: Client, rawTerm: string): Promise<string> {
    const t = rawTerm.trim().slice(0, 512);
    const hit = this.map.get(t);
    if (hit) {
      return hit;
    }
    const res = await client.query<{ id: string }>(
      `
      INSERT INTO tdd_glossary_terms (term, description)
      VALUES ($1, '')
      ON CONFLICT (term) DO UPDATE SET term = EXCLUDED.term
      RETURNING id
      `,
      [t],
    );
    const id = res.rows[0]!.id;
    this.map.set(t, id);
    return id;
  }
}

class TagIdCache {
  private readonly map = new Map<string, string>();

  public async refresh(client: Client): Promise<void> {
    this.map.clear();
    const res = await client.query<{ id: string; name: string }>(`SELECT id, name FROM tdd_tags`);
    for (const row of res.rows) {
      this.map.set(row.name, row.id);
    }
  }

  public async getOrCreateId(client: Client, rawName: string): Promise<string> {
    const name = rawName.trim().slice(0, 256);
    const hit = this.map.get(name);
    if (hit) {
      return hit;
    }
    const res = await client.query<{ id: string }>(
      `INSERT INTO tdd_tags (name) VALUES ($1) ON CONFLICT (name) DO UPDATE SET name = EXCLUDED.name RETURNING id`,
      [name],
    );
    const id = res.rows[0]!.id;
    this.map.set(name, id);
    return id;
  }
}

async function insertOrderedContentRows(
  client: Client,
  table: string,
  questionId: string,
  contents: string[],
): Promise<void> {
  if (contents.length === 0) {
    return;
  }
  const idx = contents.map((_, i) => i + 1);
  await client.query(
    `
    INSERT INTO ${table} (question_id, idx, content)
    SELECT $1, u.i, u.c FROM unnest($2::int[], $3::text[]) AS u(i, c)
    `,
    [questionId, idx, contents],
  );
}

async function insertSampleExamples(
  client: Client,
  questionId: string,
  samples: Array<Record<string, unknown>>,
): Promise<void> {
  if (samples.length === 0) {
    return;
  }
  const idx = samples.map((_, i) => i + 1);
  const inputs = samples.map((s) => str((s ?? {}).input));
  const outputs = samples.map((s) => str((s ?? {}).output));
  await client.query(
    `
    INSERT INTO tdd_question_sample_examples (question_id, idx, input, output)
    SELECT $1, u.i, u.inp, u.outp FROM unnest($2::int[], $3::text[], $4::text[]) AS u(i, inp, outp)
    `,
    [questionId, idx, inputs, outputs],
  );
}

async function insertRelatedExternal(
  client: Client,
  questionId: string,
  related: string[],
): Promise<void> {
  if (related.length === 0) {
    return;
  }
  const idx = related.map((_, i) => i);
  await client.query(
    `
    INSERT INTO tdd_question_related (question_id, related_external_id, idx)
    SELECT $1, u.rid, u.i FROM unnest($2::text[], $3::int[]) AS u(rid, i)
    `,
    [questionId, related, idx],
  );
}

function checksumForQuestion(q: Record<string, unknown>): string {
  const answers = (q.answers ?? {}) as Record<string, unknown>;
  return createHash('sha256')
    .update(
      JSON.stringify({
        id: q.id,
        title: q.title,
        pattern: q.pattern,
        difficulty: q.difficulty,
        question_description: q.question_description,
        answers: {
          short: answers.short_answer,
          detailed: answers.detailed_answer,
          deep: answers.deep_dive_answer,
        },
      }),
    )
    .digest('hex');
}

async function upsertOneQuestion(
  client: Client,
  raw: unknown,
  sourceVersion: string,
  importBatchId: string,
  termCache: GlossaryTermIdCache,
  tagCache: TagIdCache,
): Promise<void> {
  const q = (raw ?? {}) as Record<string, unknown>;
  const externalId = str(q.id);
  if (!externalId) {
    return;
  }
  const answers = (q.answers ?? {}) as Record<string, unknown>;
  const shortAns = str(answers.short_answer);
  const detailedAns = str(answers.detailed_answer);
  const deepDive = answers.deep_dive_answer;
  const deepJson =
    deepDive !== null && deepDive !== undefined && typeof deepDive === 'object'
      ? JSON.stringify(deepDive)
      : JSON.stringify({});

  const checksum = checksumForQuestion(q);
  const mermaidJson =
    q.mermaid_diagrams !== null && q.mermaid_diagrams !== undefined && typeof q.mermaid_diagrams === 'object'
      ? JSON.stringify(q.mermaid_diagrams)
      : JSON.stringify({});

  const ins = await client.query<{ id: string }>(
    `
    INSERT INTO tdd_questions (
      external_id, pattern, difficulty, role, question_type, title,
      question_description, input, output, test_check,
      answer_short, answer_detailed, answer_deep_dive, mock_interview, ui_metadata,
      mermaid_diagrams,
      source_version, import_batch_id, checksum
    )
    VALUES (
      $1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13::jsonb,$14::jsonb,$15::jsonb,$16::jsonb,$17,$18::uuid,$19
    )
    ON CONFLICT (external_id) DO UPDATE SET
      pattern = EXCLUDED.pattern,
      difficulty = EXCLUDED.difficulty,
      role = EXCLUDED.role,
      question_type = EXCLUDED.question_type,
      title = EXCLUDED.title,
      question_description = EXCLUDED.question_description,
      input = EXCLUDED.input,
      output = EXCLUDED.output,
      test_check = EXCLUDED.test_check,
      answer_short = EXCLUDED.answer_short,
      answer_detailed = EXCLUDED.answer_detailed,
      answer_deep_dive = EXCLUDED.answer_deep_dive,
      mock_interview = EXCLUDED.mock_interview,
      ui_metadata = EXCLUDED.ui_metadata,
      mermaid_diagrams = EXCLUDED.mermaid_diagrams,
      source_version = EXCLUDED.source_version,
      import_batch_id = EXCLUDED.import_batch_id,
      checksum = EXCLUDED.checksum,
      updated_at = NOW()
    RETURNING id
    `,
    [
      externalId,
      str(q.pattern),
      str(q.difficulty),
      str(q.role),
      str(q.question_type),
      str(q.title).slice(0, 512),
      str(q.question_description),
      str(q.input),
      str(q.output),
      str(q.test_check),
      shortAns,
      detailedAns,
      deepJson,
      JSON.stringify(q.mock_interview ?? {}),
      JSON.stringify(q.ui_metadata ?? {}),
      mermaidJson,
      sourceVersion,
      importBatchId,
      checksum,
    ],
  );

  const questionId = ins.rows[0]!.id;

  await client.query(`DELETE FROM tdd_question_topics WHERE question_id = $1`, [questionId]);
  await client.query(`DELETE FROM tdd_question_related WHERE question_id = $1`, [questionId]);
  await client.query(`DELETE FROM tdd_question_evaluation_criteria WHERE question_id = $1`, [questionId]);
  await client.query(`DELETE FROM tdd_question_common_mistakes WHERE question_id = $1`, [questionId]);
  await client.query(`DELETE FROM tdd_question_follow_ups WHERE question_id = $1`, [questionId]);
  await client.query(`DELETE FROM tdd_question_sample_examples WHERE question_id = $1`, [questionId]);
  await client.query(`DELETE FROM tdd_question_hints WHERE question_id = $1`, [questionId]);
  await client.query(`DELETE FROM tdd_question_constraints WHERE question_id = $1`, [questionId]);
  await client.query(`DELETE FROM tdd_question_tags WHERE question_id = $1`, [questionId]);

  await insertOrderedContentRows(client, 'tdd_question_constraints', questionId, strArr(q.constraints));
  await insertOrderedContentRows(client, 'tdd_question_hints', questionId, strArr(q.hints));
  await insertSampleExamples(client, questionId, Array.isArray(q.sample_examples) ? q.sample_examples : []);
  await insertOrderedContentRows(client, 'tdd_question_follow_ups', questionId, strArr(q.follow_ups));
  await insertOrderedContentRows(client, 'tdd_question_common_mistakes', questionId, strArr(q.common_mistakes));
  await insertOrderedContentRows(client, 'tdd_question_evaluation_criteria', questionId, strArr(q.evaluation_criteria));
  await insertRelatedExternal(client, questionId, strArr(q.related_questions));

  const tagIds: string[] = [];
  for (const tag of strArr(q.tags)) {
    const t = tag.trim();
    if (!t) {
      continue;
    }
    tagIds.push(await tagCache.getOrCreateId(client, t));
  }
  const uniqueTagIds = [...new Set(tagIds)];
  if (uniqueTagIds.length > 0) {
    await client.query(
      `
      INSERT INTO tdd_question_tags (question_id, tag_id)
      SELECT $1, x.tid FROM unnest($2::uuid[]) AS x(tid)
      ON CONFLICT DO NOTHING
      `,
      [questionId, uniqueTagIds],
    );
  }

  const topicTerms = dedupeTopicTerms(conceptTopicStrings(q));
  if (topicTerms.length === 0) {
    return;
  }
  const termIds: string[] = [];
  const sortOrders: number[] = [];
  let ord = 0;
  for (const topicStr of topicTerms) {
    ord += 1;
    termIds.push(await termCache.getOrCreateId(client, topicStr));
    sortOrders.push(ord);
  }
  await client.query(
    `
    INSERT INTO tdd_question_topics (question_id, term_id, sort_order)
    SELECT $1, u.tid, u.ord FROM unnest($2::uuid[], $3::int[]) AS u(tid, ord)
    `,
    [questionId, termIds, sortOrders],
  );
}

export async function importTddCorpus(
  client: Client,
  jsonText: string,
  options: { mode: 'upsert' | 'replace'; slug?: string; topicsIndexJson?: string | null },
): Promise<{ imported: number }> {
  const root = JSON.parse(jsonText) as TddRoot;
  const questions = Array.isArray(root.questions) ? root.questions : [];
  const slug = options.slug ?? DEFAULT_SLUG;
  const platform = (root.platform ?? {}) as Record<string, unknown>;
  const sourceVersion = str(platform.version) || 'v1';
  const importBatchId = randomUUID();

  if (options.mode === 'replace') {
    await replaceAllTdd(client);
  }

  const topicsIndexText = options.topicsIndexJson?.trim();
  if (topicsIndexText) {
    await upsertGlossaryFromTopicsIndex(client, topicsIndexText);
  }

  const termCache = new GlossaryTermIdCache();
  await termCache.refresh(client);

  const tagCache = new TagIdCache();
  await tagCache.refresh(client);

  await upsertBundle(client, root, slug);

  let imported = 0;
  for (const q of questions) {
    const ext = str((q as Record<string, unknown>).id);
    if (!ext) {
      continue;
    }
    await upsertOneQuestion(client, q, sourceVersion, importBatchId, termCache, tagCache);
    imported += 1;
  }

  return { imported };
}
