import { NotFoundException } from '@nestjs/common';

import { TddQuestionEntity } from './tdd-question.entity';
import { TechnicalDeepDivesService } from './technical-deep-dives.service';

function makeQuestionRow(overrides: Partial<TddQuestionEntity> = {}): TddQuestionEntity {
  return {
    id: 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa',
    externalId: 'SD-001',
    pattern: 'System Design',
    difficulty: 'Hard',
    role: 'Backend',
    questionType: 'Architecture',
    title: 'Design X',
    questionDescription: 'Desc',
    input: 'in',
    output: 'out',
    testCheck: 'ok',
    answerShort: 'short',
    answerDetailed: 'detailed',
    answerDeepDive: { sections: ['a'] },
    mockInterview: {},
    uiMetadata: {},
    mermaidDiagrams: {},
    sourceVersion: 'v1',
    importBatchId: null,
    checksum: null,
    createdAt: new Date(),
    updatedAt: new Date(),
    ...overrides,
  } as TddQuestionEntity;
}

describe('TechnicalDeepDivesService', () => {
  const bundleRepository = { findOne: jest.fn() };
  let questionRepository: {
    createQueryBuilder: jest.Mock;
    findOne: jest.Mock;
    query: jest.Mock;
  };
  let service: TechnicalDeepDivesService;

  beforeEach(() => {
    questionRepository = {
      createQueryBuilder: jest.fn(),
      findOne: jest.fn(),
      query: jest.fn(),
    };
    service = new TechnicalDeepDivesService(
      questionRepository as never,
      bundleRepository as never,
    );
    jest.clearAllMocks();
    questionRepository.query.mockResolvedValue([]);
  });

  it('getBundle delegates to repository', async () => {
    bundleRepository.findOne.mockResolvedValue({ slug: 's' });
    await expect(service.getBundle('s')).resolves.toEqual({ slug: 's' });
    expect(bundleRepository.findOne).toHaveBeenCalledWith({ where: { slug: 's' } });
  });

  it('getFilterFacets aggregates distinct columns', async () => {
    questionRepository.query
      .mockResolvedValueOnce([{ v: 'P' }])
      .mockResolvedValueOnce([{ v: 'D' }])
      .mockResolvedValueOnce([{ v: 'R' }])
      .mockResolvedValueOnce([{ v: 'Q' }]);
    await expect(service.getFilterFacets()).resolves.toEqual({
      patterns: ['P'],
      difficulties: ['D'],
      roles: ['R'],
      questionTypes: ['Q'],
    });
  });

  it('list applies filters and returns pagination', async () => {
    const row = makeQuestionRow();
    const qb = {
      andWhere: jest.fn().mockReturnThis(),
      orderBy: jest.fn().mockReturnThis(),
      skip: jest.fn().mockReturnThis(),
      take: jest.fn().mockReturnThis(),
      getManyAndCount: jest.fn().mockResolvedValue([[row], 40]),
    };
    questionRepository.createQueryBuilder.mockReturnValue(qb);
    questionRepository.query.mockImplementation((sql: string) => {
      if (sql.includes('tdd_question_tags')) {
        return Promise.resolve([{ question_id: row.id, tags: ['t'] }]);
      }
      if (sql.includes('tdd_question_topics tqt')) {
        return Promise.resolve([{ question_id: row.id, terms: ['Topic A'] }]);
      }
      return Promise.resolve([]);
    });

    const result = await service.list({
      pattern: 'System Design',
      difficulty: 'Hard',
      role: 'Backend',
      questionType: 'Architecture',
      q: 'gateway',
      page: 2,
      pageSize: 10,
    });

    expect(qb.andWhere).toHaveBeenCalled();
    expect(result.items).toHaveLength(1);
    expect(result.total).toBe(40);
    expect(result.page).toBe(2);
    expect(result.pageSize).toBe(10);
    expect(result.totalPages).toBe(4);
    expect(result.items[0].conceptTopics).toEqual(['Topic A']);
  });

  it('findByExternalId returns detail', async () => {
    const row = makeQuestionRow();
    questionRepository.findOne.mockResolvedValue(row);
    questionRepository.query.mockImplementation((sql: string) => {
      if (sql.includes('tdd_question_tags')) {
        return Promise.resolve([{ question_id: row.id, tags: ['tag1'] }]);
      }
      if (sql.includes('FROM tdd_question_topics tqt') && sql.includes('gt.description')) {
        return Promise.resolve([{ term: 'API Gateway', description: 'Edge policy enforcement.' }]);
      }
      return Promise.resolve([]);
    });
    const detail = await service.findByExternalId('SD-001');
    expect(detail.externalId).toBe('SD-001');
    expect(detail.answers.shortAnswer).toBe('short');
    expect(detail.answers.deepDiveAnswer).toEqual({ sections: ['a'] });
    expect(detail.tags).toEqual(['tag1']);
    expect(detail.topics).toEqual([{ term: 'API Gateway', description: 'Edge policy enforcement.' }]);
    expect(detail.conceptTopics).toEqual(['API Gateway']);
  });

  it('findById throws when missing', async () => {
    questionRepository.findOne.mockResolvedValue(null);
    await expect(service.findById('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa')).rejects.toBeInstanceOf(
      NotFoundException,
    );
  });
});
