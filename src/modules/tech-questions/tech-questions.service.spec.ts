import { TechQuestionEntity } from './tech-question.entity';
import { TechQuestionsService } from './tech-questions.service';

describe('TechQuestionsService', () => {
  let repo: {
    createQueryBuilder: jest.Mock;
    query: jest.Mock;
  };
  let service: TechQuestionsService;

  beforeEach(() => {
    repo = {
      createQueryBuilder: jest.fn(),
      query: jest.fn(),
    };
    service = new TechQuestionsService(repo as never);
    jest.clearAllMocks();
    repo.query.mockResolvedValue([]);
  });

  it('lists with filters and tag aggregation', async () => {
    const item = {
      id: 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb',
      externalId: 'T-1',
      pattern: 'SQL',
      difficulty: 'Easy',
      title: 'Joins',
      problemStatement: 'ps',
      schemaOrDataModel: 'sch',
      inputOrTask: 'in',
      expectedOutput: 'out',
    } as TechQuestionEntity;

    const qb = {
      andWhere: jest.fn().mockReturnThis(),
      orderBy: jest.fn().mockReturnThis(),
      addOrderBy: jest.fn().mockReturnThis(),
      skip: jest.fn().mockReturnThis(),
      take: jest.fn().mockReturnThis(),
      getManyAndCount: jest.fn().mockResolvedValue([[item], 3]),
    };
    repo.createQueryBuilder.mockReturnValue(qb);
    repo.query.mockResolvedValue([{ question_id: item.id, tags: ['sql'] }]);

    const out = await service.list({
      pattern: 'SQL',
      difficulty: 'Easy',
      q: 'join',
      page: 1,
      pageSize: 20,
    });

    expect(out.items[0].tags).toEqual(['sql']);
    expect(out.items[0].problemDescription).toBe('ps');
    expect(out.total).toBe(3);
    expect(out.totalPages).toBe(1);
    expect(qb.andWhere).toHaveBeenCalled();
  });

  it('loadTags returns empty map when no ids', async () => {
    const qb = {
      andWhere: jest.fn().mockReturnThis(),
      orderBy: jest.fn().mockReturnThis(),
      addOrderBy: jest.fn().mockReturnThis(),
      skip: jest.fn().mockReturnThis(),
      take: jest.fn().mockReturnThis(),
      getManyAndCount: jest.fn().mockResolvedValue([[], 0]),
    };
    repo.createQueryBuilder.mockReturnValue(qb);
    const out = await service.list({});
    expect(out.items).toHaveLength(0);
    expect(repo.query).not.toHaveBeenCalled();
  });
});
