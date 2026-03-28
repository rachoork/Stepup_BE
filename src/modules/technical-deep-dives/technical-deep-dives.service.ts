import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';

import { TddContentBundleEntity } from './tdd-content-bundle.entity';
import { TddQuestionEntity } from './tdd-question.entity';

export interface TddQuestionListRow {
  id: string;
  externalId: string;
  pattern: string;
  difficulty: string;
  role: string;
  questionType: string;
  title: string;
  questionDescription: string;
  input: string;
  output: string;
  testCheck: string;
  tags: string[];
  /** Glossary term labels (same order as in corpus `concept_topics` / `topics`). */
  conceptTopics: string[];
  /** Mermaid diagram bundle (`related`, `associated`, format, version, …). */
  mermaidDiagrams: Record<string, unknown>;
  uiMetadata: Record<string, unknown>;
}

export interface TddFilterFacets {
  patterns: string[];
  difficulties: string[];
  roles: string[];
  questionTypes: string[];
}

export interface TddQuestionDetail extends TddQuestionListRow {
  /** Enriched glossary rows (term + canonical description from `topics_index`). */
  topics: { term: string; description: string }[];
  constraints: string[];
  hints: string[];
  sampleExamples: { input: string; output: string }[];
  followUps: string[];
  commonMistakes: string[];
  evaluationCriteria: string[];
  relatedExternalIds: string[];
  mockInterview: Record<string, unknown>;
  answers: {
    shortAnswer: string;
    detailedAnswer: string;
    deepDiveAnswer: Record<string, unknown>;
  };
}

@Injectable()
export class TechnicalDeepDivesService {
  public constructor(
    @InjectRepository(TddQuestionEntity)
    private readonly questionRepository: Repository<TddQuestionEntity>,
    @InjectRepository(TddContentBundleEntity)
    private readonly bundleRepository: Repository<TddContentBundleEntity>,
  ) {}

  public async getBundle(slug = 'faang-platform-v1'): Promise<TddContentBundleEntity | null> {
    return this.bundleRepository.findOne({ where: { slug } });
  }

  /**
   * Distinct facet values aligned with list query params: pattern, difficulty, role, questionType.
   */
  public async getFilterFacets(): Promise<TddFilterFacets> {
    const [patterns, difficulties, roles, questionTypes] = await Promise.all([
      this.distinctFacetColumn('pattern'),
      this.distinctFacetColumn('difficulty'),
      this.distinctFacetColumn('role'),
      this.distinctFacetColumn('question_type'),
    ]);
    return { patterns, difficulties, roles, questionTypes };
  }

  public async list(input: {
    pattern?: string;
    difficulty?: string;
    role?: string;
    questionType?: string;
    q?: string;
    page?: number;
    pageSize?: number;
    limit?: number;
  }): Promise<{
    items: TddQuestionListRow[];
    total: number;
    page: number;
    pageSize: number;
    totalPages: number;
  }> {
    const page = Math.max(1, Number(input.page ?? 1));
    const pageSize = Math.min(100, Math.max(1, Number(input.pageSize ?? input.limit ?? 20)));
    const qb = this.questionRepository.createQueryBuilder('q');
    if (input.pattern?.trim()) {
      qb.andWhere('q.pattern = :pattern', { pattern: input.pattern.trim() });
    }
    if (input.difficulty?.trim()) {
      qb.andWhere('q.difficulty = :difficulty', { difficulty: input.difficulty.trim() });
    }
    if (input.role?.trim()) {
      qb.andWhere('q.role = :role', { role: input.role.trim() });
    }
    if (input.questionType?.trim()) {
      qb.andWhere('q.questionType = :questionType', { questionType: input.questionType.trim() });
    }
    if (input.q?.trim()) {
      qb.andWhere('(q.title ILIKE :query OR q.questionDescription ILIKE :query)', {
        query: `%${input.q.trim()}%`,
      });
    }
    qb.orderBy('q.externalId', 'ASC').skip((page - 1) * pageSize).take(pageSize);
    const [rows, total] = await qb.getManyAndCount();
    const ids = rows.map((r) => r.id);
    const [tagsById, conceptTopicsById] = await Promise.all([
      this.loadTagNames(ids),
      this.loadConceptTopicTerms(ids),
    ]);
    const items = rows.map((r) =>
      this.toListRow(r, tagsById.get(r.id) ?? [], conceptTopicsById.get(r.id) ?? []),
    );
    return {
      items,
      total,
      page,
      pageSize,
      totalPages: Math.max(1, Math.ceil(total / pageSize)),
    };
  }

  public async findById(id: string): Promise<TddQuestionDetail> {
    const row = await this.questionRepository.findOne({ where: { id } });
    if (!row) {
      throw new NotFoundException(`Technical deep dive question ${id} not found`);
    }
    return this.loadDetail(row);
  }

  public async findByExternalId(externalId: string): Promise<TddQuestionDetail> {
    const row = await this.questionRepository.findOne({ where: { externalId } });
    if (!row) {
      throw new NotFoundException(`Technical deep dive question ${externalId} not found`);
    }
    return this.loadDetail(row);
  }

  private async distinctFacetColumn(
    column: 'pattern' | 'difficulty' | 'role' | 'question_type',
  ): Promise<string[]> {
    const rows = await this.questionRepository.query<{ v: string }[]>(
      `
        SELECT DISTINCT TRIM(q.${column}) AS v
        FROM tdd_questions q
        WHERE TRIM(COALESCE(q.${column}, '')) <> ''
        ORDER BY TRIM(q.${column}) ASC
      `,
    );
    return rows.map((r) => r.v).filter((v) => v.length > 0);
  }

  private async loadConceptTopicTerms(questionIds: string[]): Promise<Map<string, string[]>> {
    if (questionIds.length === 0) {
      return new Map();
    }
    const res = await this.questionRepository.query<{ question_id: string; terms: string[] | null }[]>(
      `
        SELECT tqt.question_id, ARRAY_AGG(gt.term ORDER BY tqt.sort_order) AS terms
        FROM tdd_question_topics tqt
        INNER JOIN tdd_glossary_terms gt ON gt.id = tqt.term_id
        WHERE tqt.question_id = ANY($1::uuid[])
        GROUP BY tqt.question_id
      `,
      [questionIds],
    );
    const map = new Map<string, string[]>();
    for (const r of res) {
      map.set(r.question_id, Array.isArray(r.terms) ? r.terms : []);
    }
    return map;
  }

  private async loadTagNames(questionIds: string[]): Promise<Map<string, string[]>> {
    if (questionIds.length === 0) {
      return new Map();
    }
    const res = await this.questionRepository.query<{ question_id: string; tags: string[] | null }[]>(
      `
        SELECT tqt.question_id, ARRAY_AGG(tt.name ORDER BY tt.name) AS tags
        FROM tdd_question_tags tqt
        INNER JOIN tdd_tags tt ON tt.id = tqt.tag_id
        WHERE tqt.question_id = ANY($1::uuid[])
        GROUP BY tqt.question_id
      `,
      [questionIds],
    );
    const map = new Map<string, string[]>();
    for (const r of res) {
      map.set(r.question_id, Array.isArray(r.tags) ? r.tags : []);
    }
    return map;
  }

  private toListRow(row: TddQuestionEntity, tags: string[], conceptTopics: string[]): TddQuestionListRow {
    return {
      id: row.id,
      externalId: row.externalId,
      pattern: row.pattern,
      difficulty: row.difficulty,
      role: row.role,
      questionType: row.questionType,
      title: row.title,
      questionDescription: row.questionDescription,
      input: row.input,
      output: row.output,
      testCheck: row.testCheck,
      tags,
      conceptTopics,
      mermaidDiagrams: row.mermaidDiagrams ?? {},
      uiMetadata: row.uiMetadata ?? {},
    };
  }

  private async loadDetail(row: TddQuestionEntity): Promise<TddQuestionDetail> {
    const qid = row.id;
    const tags = (await this.loadTagNames([qid])).get(qid) ?? [];
    const topicsEnriched = await this.loadTopicsEnriched(qid);
    const conceptTopics = topicsEnriched.map((t) => t.term);
    const [constraints, hints, samples, followUps, mistakes, criteria, related] = await Promise.all([
      this.stringsOrdered('tdd_question_constraints', qid),
      this.stringsOrdered('tdd_question_hints', qid),
      this.samplesOrdered(qid),
      this.stringsOrdered('tdd_question_follow_ups', qid),
      this.stringsOrdered('tdd_question_common_mistakes', qid),
      this.stringsOrdered('tdd_question_evaluation_criteria', qid),
      this.relatedOrdered(qid),
    ]);
    return {
      ...this.toListRow(row, tags, conceptTopics),
      topics: topicsEnriched,
      constraints,
      hints,
      sampleExamples: samples,
      followUps,
      commonMistakes: mistakes,
      evaluationCriteria: criteria,
      relatedExternalIds: related,
      mockInterview: row.mockInterview ?? {},
      answers: {
        shortAnswer: row.answerShort,
        detailedAnswer: row.answerDetailed,
        deepDiveAnswer: row.answerDeepDive ?? {},
      },
    };
  }

  private async loadTopicsEnriched(questionId: string): Promise<{ term: string; description: string }[]> {
    const rows = await this.questionRepository.query<{ term: string; description: string }[]>(
      `
        SELECT gt.term, gt.description
        FROM tdd_question_topics tqt
        INNER JOIN tdd_glossary_terms gt ON gt.id = tqt.term_id
        WHERE tqt.question_id = $1
        ORDER BY tqt.sort_order ASC
      `,
      [questionId],
    );
    return rows.map((r) => ({ term: r.term, description: r.description ?? '' }));
  }

  private async stringsOrdered(table: string, questionId: string): Promise<string[]> {
    const rows = await this.questionRepository.query<{ content: string }[]>(
      `SELECT content FROM ${table} WHERE question_id = $1 ORDER BY idx ASC`,
      [questionId],
    );
    return rows.map((r) => r.content);
  }

  private async samplesOrdered(questionId: string): Promise<{ input: string; output: string }[]> {
    const rows = await this.questionRepository.query<{ input: string; output: string }[]>(
      `SELECT input, output FROM tdd_question_sample_examples WHERE question_id = $1 ORDER BY idx ASC`,
      [questionId],
    );
    return rows.map((r) => ({ input: r.input ?? '', output: r.output ?? '' }));
  }

  private async relatedOrdered(questionId: string): Promise<string[]> {
    const rows = await this.questionRepository.query<{ related_external_id: string }[]>(
      `SELECT related_external_id FROM tdd_question_related WHERE question_id = $1 ORDER BY idx ASC, related_external_id ASC`,
      [questionId],
    );
    return rows.map((r) => r.related_external_id);
  }
}
