import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { FindOptionsWhere, ILike, Repository } from 'typeorm';

import { DsaQuestionEntity } from './dsa-question.entity';

interface ListDsaQuestionsInput {
  page?: number;
  limit?: number;
  difficulty?: string;
  topic?: string;
  platform?: string;
  q?: string;
}

@Injectable()
export class DsaQuestionsService {
  public constructor(
    @InjectRepository(DsaQuestionEntity)
    private readonly repository: Repository<DsaQuestionEntity>,
  ) {}

  public list(input: ListDsaQuestionsInput): Promise<[DsaQuestionEntity[], number]> {
    const page = input.page ?? 1;
    const limit = Math.min(100, Math.max(1, input.limit ?? 100));
    const where: FindOptionsWhere<DsaQuestionEntity>[] = [];
    const baseWhere: FindOptionsWhere<DsaQuestionEntity> = {};
    if (input.difficulty) {
      baseWhere.difficulty = input.difficulty;
    }

    const searchTerms = [input.q, input.topic, input.platform]
      .map((v) => (v ?? '').trim())
      .filter((v) => v.length > 0);

    if (searchTerms.length === 0) {
      where.push(baseWhere);
    } else {
      for (const term of searchTerms) {
        where.push({
          ...baseWhere,
          title: ILike(`%${term}%`),
        });
      }
    }

    return this.repository.findAndCount({
      where,
      order: { title: 'ASC' },
      skip: (page - 1) * limit,
      take: limit,
    });
  }
}
