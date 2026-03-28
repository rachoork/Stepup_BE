import { Injectable } from '@nestjs/common';
import { createHash, randomUUID } from 'crypto';
import { existsSync, readFileSync } from 'fs';
import { resolve } from 'path';
import { Client } from 'pg';

import { parseEnrichedDsaCsv } from '../../database/seeds/parse-question-doc';
import { seedDsaQuestions } from '../../database/seeds/seed-dsa-questions';
import { upsertDsaQuestions } from '../../database/seeds/upsert-dsa-questions';
import { DsaQuestionSeed } from '../../database/seeds/types';
import { importTddCorpus, parseTddCorpus } from '../../database/seeds/tdd-corpus-import';
import { UpsertTechQuestionDto } from './dto/upsert-tech-question.dto';

@Injectable()
export class QuestionBankImportService {
  /** Loads `topics_index.json` from cwd when present (glossary descriptions for concept topics). */
  private loadTopicsIndexJsonFromCwd(): string | undefined {
    const envPath = process.env.TDD_TOPICS_INDEX_PATH?.trim();
    if (envPath && existsSync(envPath)) {
      return readFileSync(envPath, 'utf-8');
    }
    const defaultPath = resolve(process.cwd(), 'topics_index.json');
    if (existsSync(defaultPath)) {
      return readFileSync(defaultPath, 'utf-8');
    }
    return undefined;
  }

  private makeClient(): Client {
    return new Client({
      host: process.env.DB_HOST ?? 'localhost',
      port: Number(process.env.DB_PORT ?? 5432),
      user: process.env.DB_USER ?? 'postgres',
      password: process.env.DB_PASSWORD ?? 'postgres',
      database: process.env.DB_NAME ?? 'stepup',
    });
  }

  public parseDsaEnrichedCsv(csvText: string): { count: number } {
    const rows = parseEnrichedDsaCsv(csvText);
    return { count: rows.length };
  }

  public async upsertSingleDsaQuestion(question: DsaQuestionSeed): Promise<{ imported: number }> {
    const client = this.makeClient();
    await client.connect();
    try {
      await client.query('BEGIN');
      const imported = await upsertDsaQuestions(client, [question], { replaceRelations: true });
      await client.query('COMMIT');
      return { imported };
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally {
      await client.end();
    }
  }

  public async importDsaEnrichedCsv(csvText: string): Promise<{ imported: number }> {
    const questions = parseEnrichedDsaCsv(csvText);
    const client = this.makeClient();
    await client.connect();
    try {
      await client.query('BEGIN');
      const imported = await upsertDsaQuestions(client, questions, { replaceRelations: true });
      await client.query('COMMIT');
      return { imported };
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally {
      await client.end();
    }
  }

  public async importDsaEnrichedCsvReplace(csvText: string): Promise<{ imported: number }> {
    const questions = parseEnrichedDsaCsv(csvText);
    const client = this.makeClient();
    await client.connect();
    try {
      await client.query('BEGIN');
      const imported = await seedDsaQuestions(client, questions);
      await client.query('COMMIT');
      return { imported };
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally {
      await client.end();
    }
  }

  public parseTechQuestionsJson(jsonText: string): { count: number } {
    const payload = JSON.parse(jsonText) as { questions?: unknown[] };
    const questions = Array.isArray(payload.questions) ? payload.questions : [];
    return { count: questions.length };
  }

  public parseTddQuestionsJson(jsonText: string): { count: number; hasBundle: boolean } {
    const parsed = parseTddCorpus(jsonText);
    return { count: parsed.questionCount, hasBundle: parsed.hasBundle };
  }

  public async importTddQuestionsJsonUpsert(jsonText: string): Promise<{ imported: number }> {
    const client = this.makeClient();
    await client.connect();
    try {
      await client.query('BEGIN');
      const result = await importTddCorpus(client, jsonText, {
        mode: 'upsert',
        topicsIndexJson: this.loadTopicsIndexJsonFromCwd(),
      });
      await client.query('COMMIT');
      return result;
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally {
      await client.end();
    }
  }

  public async importTddQuestionsJsonReplace(jsonText: string): Promise<{ imported: number }> {
    const client = this.makeClient();
    await client.connect();
    try {
      await client.query('BEGIN');
      const result = await importTddCorpus(client, jsonText, {
        mode: 'replace',
        topicsIndexJson: this.loadTopicsIndexJsonFromCwd(),
      });
      await client.query('COMMIT');
      return result;
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally {
      await client.end();
    }
  }

  public async upsertSingleTechQuestion(input: UpsertTechQuestionDto): Promise<{ imported: number }> {
    const client = this.makeClient();
    await client.connect();
    try {
      await client.query('BEGIN');
      await this.upsertTechQuestion(client, input, {
        sourceVersion: 'manual',
        importBatchId: randomUUID(),
      });
      await client.query('COMMIT');
      return { imported: 1 };
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally {
      await client.end();
    }
  }

  public async importTechQuestionsJsonUpsert(jsonText: string): Promise<{ imported: number }> {
    const payload = JSON.parse(jsonText) as { meta?: { version?: string }; questions?: unknown[] };
    const questions = Array.isArray(payload.questions) ? payload.questions : [];
    const mapped = questions.map((q, idx) => this.mapTechQuestion(q, idx + 1));
    const sourceVersion = (payload.meta?.version ?? 'v1').trim() || 'v1';
    const importBatchId = randomUUID();
    const client = this.makeClient();
    await client.connect();
    try {
      await client.query('BEGIN');
      for (const question of mapped) {
        await this.upsertTechQuestion(client, question, { sourceVersion, importBatchId });
      }
      await client.query('COMMIT');
      return { imported: mapped.length };
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally {
      await client.end();
    }
  }

  public async importTechQuestionsJsonReplace(jsonText: string): Promise<{ imported: number }> {
    const payload = JSON.parse(jsonText) as { meta?: { version?: string }; questions?: unknown[] };
    const questions = Array.isArray(payload.questions) ? payload.questions : [];
    const mapped = questions.map((q, idx) => this.mapTechQuestion(q, idx + 1));
    const sourceVersion = (payload.meta?.version ?? 'v1').trim() || 'v1';
    const importBatchId = randomUUID();
    const client = this.makeClient();
    await client.connect();
    try {
      await client.query('BEGIN');
      await client.query(
        'TRUNCATE tech_question_examples, tech_question_hints, tech_question_constraints, tech_question_tags, tech_tags, tech_questions RESTART IDENTITY CASCADE',
      );
      for (const question of mapped) {
        await this.upsertTechQuestion(client, question, { sourceVersion, importBatchId });
      }
      await client.query('COMMIT');
      return { imported: mapped.length };
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally {
      await client.end();
    }
  }

  private mapTechQuestion(raw: unknown, fallbackIndex: number): UpsertTechQuestionDto {
    const q = (raw ?? {}) as Record<string, unknown>;
    const id = String(q.id ?? fallbackIndex).trim();
    const patternRaw = String(q.pattern ?? '').toUpperCase();
    const pattern: 'SQL' | 'NoSQL' = patternRaw === 'NOSQL' ? 'NoSQL' : 'SQL';
    const difficultyRaw = String(q.difficulty ?? 'Medium').trim();
    const difficulty: 'Easy' | 'Medium' | 'Hard+' =
      difficultyRaw === 'Easy' || difficultyRaw === 'Hard+' ? difficultyRaw : 'Medium';
    const sampleExamples = Array.isArray(q.sample_examples)
      ? q.sample_examples.map((x) => {
          const row = (x ?? {}) as Record<string, unknown>;
          return {
            input: String(row.input ?? ''),
            output: String(row.output ?? ''),
          };
        })
      : [];

    return {
      externalId: `tech-${id}`,
      pattern,
      difficulty,
      title: String(q.title ?? '').trim(),
      problemDescription: String((q.problem_description ?? q.scenario ?? '') as string).trim(),
      schemaOrDataModel: String((q.schema ?? q.data_model ?? '') as string).trim(),
      inputOrTask: String((q.input ?? q.task ?? '') as string).trim(),
      output: String(q.output ?? '').trim(),
      testCheck: String(q.test_check ?? '').trim(),
      constraints: Array.isArray(q.constraints) ? q.constraints.map((x) => String(x)) : [],
      tags: Array.isArray(q.tags) ? q.tags.map((x) => String(x)) : [],
      hints: Array.isArray(q.hints) ? q.hints.map((x) => String(x)) : [],
      sampleExamples,
      metadata: q,
    };
  }

  private async upsertTechQuestion(
    client: Client,
    dto: UpsertTechQuestionDto,
    context: { sourceVersion: string; importBatchId: string },
  ): Promise<void> {
    const checksum = createHash('sha256')
      .update(
        JSON.stringify({
          externalId: dto.externalId,
          pattern: dto.pattern,
          difficulty: dto.difficulty,
          title: dto.title,
          problemDescription: dto.problemDescription ?? '',
          schemaOrDataModel: dto.schemaOrDataModel ?? '',
          inputOrTask: dto.inputOrTask ?? '',
          output: dto.output ?? '',
          testCheck: dto.testCheck ?? '',
          constraints: dto.constraints ?? [],
          tags: dto.tags ?? [],
          hints: dto.hints ?? [],
          sampleExamples: dto.sampleExamples ?? [],
        }),
      )
      .digest('hex');

    const upsert = await client.query<{ id: string }>(
      `
      INSERT INTO tech_questions (
        external_id,
        pattern,
        difficulty,
        title,
        problem_statement,
        schema_or_data_model,
        input_or_task,
        expected_output,
        test_check,
        source_version,
        import_batch_id,
        checksum,
        metadata
      )
      VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11::uuid,$12,$13::jsonb)
      ON CONFLICT (external_id)
      DO UPDATE SET
        pattern = EXCLUDED.pattern,
        difficulty = EXCLUDED.difficulty,
        title = EXCLUDED.title,
        problem_statement = EXCLUDED.problem_statement,
        schema_or_data_model = EXCLUDED.schema_or_data_model,
        input_or_task = EXCLUDED.input_or_task,
        expected_output = EXCLUDED.expected_output,
        test_check = EXCLUDED.test_check,
        source_version = EXCLUDED.source_version,
        import_batch_id = EXCLUDED.import_batch_id,
        checksum = EXCLUDED.checksum,
        metadata = EXCLUDED.metadata
      RETURNING id
      `,
      [
        dto.externalId,
        dto.pattern,
        dto.difficulty,
        dto.title,
        dto.problemDescription ?? '',
        dto.schemaOrDataModel ?? '',
        dto.inputOrTask ?? '',
        dto.output ?? '',
        dto.testCheck ?? '',
        context.sourceVersion,
        context.importBatchId,
        checksum,
        JSON.stringify(dto.metadata ?? {}),
      ],
    );

    const questionId = upsert.rows[0]!.id;
    await client.query(`DELETE FROM tech_question_examples WHERE question_id = $1`, [questionId]);
    await client.query(`DELETE FROM tech_question_hints WHERE question_id = $1`, [questionId]);
    await client.query(`DELETE FROM tech_question_constraints WHERE question_id = $1`, [questionId]);
    await client.query(`DELETE FROM tech_question_tags WHERE question_id = $1`, [questionId]);

    for (const content of dto.constraints ?? []) {
      await client.query(
        `INSERT INTO tech_question_constraints (question_id, idx, content) VALUES ($1, COALESCE((SELECT MAX(idx)+1 FROM tech_question_constraints WHERE question_id = $1),1), $2)`,
        [questionId, content],
      );
    }
    for (const content of dto.hints ?? []) {
      await client.query(
        `INSERT INTO tech_question_hints (question_id, idx, content) VALUES ($1, COALESCE((SELECT MAX(idx)+1 FROM tech_question_hints WHERE question_id = $1),1), $2)`,
        [questionId, content],
      );
    }
    for (const sample of dto.sampleExamples ?? []) {
      await client.query(
        `INSERT INTO tech_question_examples (question_id, idx, input, output) VALUES ($1, COALESCE((SELECT MAX(idx)+1 FROM tech_question_examples WHERE question_id = $1),1), $2, $3)`,
        [questionId, sample.input ?? '', sample.output ?? ''],
      );
    }
    for (const tag of dto.tags ?? []) {
      const tagRes = await client.query<{ id: string }>(
        `INSERT INTO tech_tags (name) VALUES ($1) ON CONFLICT (name) DO UPDATE SET name = EXCLUDED.name RETURNING id`,
        [tag.trim()],
      );
      await client.query(
        `INSERT INTO tech_question_tags (question_id, tag_id) VALUES ($1, $2) ON CONFLICT DO NOTHING`,
        [questionId, tagRes.rows[0]!.id],
      );
    }
  }
}

