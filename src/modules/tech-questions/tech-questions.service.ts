import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';

import { TechQuestionEntity } from './tech-question.entity';

export interface TechQuestionUiRow {
  id: string;
  externalId: string;
  pattern: 'SQL' | 'NoSQL';
  difficulty: 'Easy' | 'Medium' | 'Hard+';
  title: string;
  problemDescription: string;
  problem_description: string;
  schema: string;
  input: string;
  output: string;
  scenario: string;
  dataModel: string;
  data_model: string;
  task: string;
  tags: string[];
}

@Injectable()
export class TechQuestionsService {
  public constructor(
    @InjectRepository(TechQuestionEntity)
    private readonly techQuestionRepository: Repository<TechQuestionEntity>,
  ) {}

  public async list(input: {
    pattern?: 'SQL' | 'NoSQL';
    difficulty?: 'Easy' | 'Medium' | 'Hard+';
    q?: string;
    page?: number;
    pageSize?: number;
  }): Promise<{ items: TechQuestionUiRow[]; total: number; page: number; pageSize: number; totalPages: number }> {
    const page = Math.max(1, Number(input.page ?? 1));
    const pageSize = Math.min(100, Math.max(1, Number(input.pageSize ?? 20)));
    const qb = this.techQuestionRepository.createQueryBuilder('q');
    if (input.pattern) {
      qb.andWhere('q.pattern = :pattern', { pattern: input.pattern });
    }
    if (input.difficulty) {
      qb.andWhere('q.difficulty = :difficulty', { difficulty: input.difficulty });
    }
    if (input.q?.trim()) {
      qb.andWhere('q.title ILIKE :query', { query: `%${input.q.trim()}%` });
    }
    qb.orderBy('q.pattern', 'ASC')
      .addOrderBy('q.difficulty', 'ASC')
      .addOrderBy('q.title', 'ASC')
      .skip((page - 1) * pageSize)
      .take(pageSize);
    const [items, total] = await qb.getManyAndCount();
    const tagsByQuestionId = await this.loadTags(items.map((item) => item.id));
    const totalPages = Math.max(1, Math.ceil(total / pageSize));
    return {
      items: items.map((item) => this.toUiRow(item, tagsByQuestionId.get(item.id) ?? [])),
      total,
      page,
      pageSize,
      totalPages,
    };
  }

  private async loadTags(questionIds: string[]): Promise<Map<string, string[]>> {
    if (questionIds.length === 0) {
      return new Map<string, string[]>();
    }
    const rows = await this.techQuestionRepository.query<
      { question_id: string; tags: string[] | null }[]
    >(
      `
        SELECT tqt.question_id, ARRAY_AGG(tt.name ORDER BY tt.name) AS tags
        FROM tech_question_tags tqt
        INNER JOIN tech_tags tt ON tt.id = tqt.tag_id
        WHERE tqt.question_id = ANY($1::uuid[])
        GROUP BY tqt.question_id
      `,
      [questionIds],
    );
    const map = new Map<string, string[]>();
    for (const row of rows) {
      map.set(row.question_id, Array.isArray(row.tags) ? row.tags : []);
    }
    return map;
  }

  private toUiRow(item: TechQuestionEntity, tags: string[]): TechQuestionUiRow {
    const problemDescription = item.problemStatement ?? '';
    const schema = item.schemaOrDataModel ?? '';
    const input = item.inputOrTask ?? '';
    const output = item.expectedOutput ?? '';
    return {
      id: item.id,
      externalId: item.externalId,
      pattern: item.pattern,
      difficulty: item.difficulty,
      title: item.title,
      problemDescription,
      problem_description: problemDescription,
      schema,
      input,
      output,
      // UI may check NoSQL naming variants; keep aliases for compatibility.
      scenario: problemDescription,
      dataModel: schema,
      data_model: schema,
      task: input,
      tags,
    };
  }
}

