import { BadGatewayException, BadRequestException, ServiceUnavailableException } from '@nestjs/common';

import { Difficulty, QuestionCategory } from '../../common/enums';
import { GenerateAiQuestionDto } from './dto/generate-ai-question.dto';
import { QuestionsAiService } from './questions-ai.service';

describe('QuestionsAiService', () => {
  const poolRow = {
    id: 'pool-1',
    title: 'Pooled',
    category: QuestionCategory.HLD,
    difficulty: Difficulty.MEDIUM,
    config: { source: 'ai_generated' },
  };

  const makeRepo = () => ({
    query: jest.fn(),
    create: jest.fn((x) => x),
  });

  const makeQuestionsService = () => ({
    create: jest.fn(),
  });

  let originalFetch: typeof global.fetch;
  let originalKey: string | undefined;
  let originalModel: string | undefined;

  beforeAll(() => {
    originalFetch = global.fetch;
    originalKey = process.env.OPENROUTER_API_KEY;
    originalModel = process.env.OPENROUTER_AI_QUESTIONS_MODEL;
  });

  afterAll(() => {
    global.fetch = originalFetch;
    process.env.OPENROUTER_API_KEY = originalKey;
    process.env.OPENROUTER_AI_QUESTIONS_MODEL = originalModel;
  });

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('returns shared_pool when pool has a row (strategy next)', async () => {
    const repository = makeRepo();
    repository.query.mockResolvedValue([poolRow]);
    const questionsService = makeQuestionsService();
    const service = new QuestionsAiService(repository as never, questionsService as never);

    const dto: GenerateAiQuestionDto = { category: QuestionCategory.HLD, strategy: 'next' };
    await expect(service.generate(dto)).resolves.toEqual({
      origin: 'shared_pool',
      question: poolRow,
    });
    expect(questionsService.create).not.toHaveBeenCalled();
  });

  it('excludes questions already seen by the same user', async () => {
    const repository = makeRepo();
    repository.query
      .mockResolvedValueOnce([{ question_id: 'seen-1' }, { question_id: 'seen-2' }])
      .mockResolvedValueOnce([poolRow]);
    const questionsService = makeQuestionsService();
    const service = new QuestionsAiService(repository as never, questionsService as never);

    const dto: GenerateAiQuestionDto = {
      category: QuestionCategory.HLD,
      strategy: 'next',
      userId: '11111111-1111-1111-1111-111111111111',
      excludeQuestionIds: ['explicit-1'],
    };
    await expect(service.generate(dto)).resolves.toEqual({
      origin: 'shared_pool',
      question: poolRow,
    });

    expect(repository.query).toHaveBeenCalledTimes(3);
    const poolCall = repository.query.mock.calls.find(
      (call) => typeof call[0] === 'string' && (call[0] as string).includes('SELECT q.external_id AS id'),
    ) as [string, unknown[]] | undefined;
    expect(poolCall).toBeDefined();
    const [poolSql, poolParams] = poolCall as [string, unknown[]];
    expect(poolSql).toContain('q.external_id NOT IN');
    expect(poolParams).toEqual([
      QuestionCategory.HLD,
      'ai_generated',
      'explicit-1',
      'seen-1',
      'seen-2',
    ]);
    const exposureCall = repository.query.mock.calls.find(
      (call) =>
        typeof call[0] === 'string' &&
        (call[0] as string).includes('INSERT INTO ai_question_exposures'),
    );
    expect(exposureCall).toBeDefined();
  });

  it('does not fail generation when seen-history lookup fails', async () => {
    const repository = makeRepo();
    repository.query.mockRejectedValueOnce(new Error('history lookup failed')).mockResolvedValueOnce([poolRow]);
    const questionsService = makeQuestionsService();
    const service = new QuestionsAiService(repository as never, questionsService as never);

    await expect(
      service.generate({
        category: QuestionCategory.HLD,
        strategy: 'next',
        userId: '11111111-1111-1111-1111-111111111111',
      }),
    ).resolves.toEqual({
      origin: 'shared_pool',
      question: poolRow,
    });
  });

  it('skips pool when strategy is fresh', async () => {
    const repository = makeRepo();
    repository.query.mockResolvedValue([poolRow]);
    const questionsService = makeQuestionsService();
    process.env.OPENROUTER_API_KEY = 'test-key';

    global.fetch = jest.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        choices: [
          {
            message: {
              content: JSON.stringify({
                id: 'new-q',
                title: 'New',
                category: 'HLD',
                difficulty: 'Medium',
                config: { description: 'D', tags: [], estimatedMinutes: 30 },
              }),
            },
          },
        ],
      }),
    }) as never;

    const saved = { ...poolRow, id: 'new-q', title: 'New' };
    questionsService.create.mockResolvedValue(saved);

    const service = new QuestionsAiService(repository as never, questionsService as never);
    const dto: GenerateAiQuestionDto = { category: QuestionCategory.HLD, strategy: 'fresh' };

    await expect(service.generate(dto)).resolves.toEqual({ origin: 'ai_new', question: saved });
    expect(repository.query).not.toHaveBeenCalled();
    expect(questionsService.create).toHaveBeenCalled();
    delete process.env.OPENROUTER_API_KEY;
    global.fetch = originalFetch;
  });

  it('treats prompt as fresh generation', async () => {
    const repository = makeRepo();
    const questionsService = makeQuestionsService();
    process.env.OPENROUTER_API_KEY = 'k';

    global.fetch = jest.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        choices: [
          {
            message: {
              content: JSON.stringify({
                id: 'auth-1',
                title: 'Auth',
                category: 'HLD',
                difficulty: 'Hard',
                config: { description: 'Build OAuth' },
              }),
            },
          },
        ],
      }),
    }) as never;

    const saved = { ...poolRow, id: 'auth-1' };
    questionsService.create.mockResolvedValue(saved);

    const service = new QuestionsAiService(repository as never, questionsService as never);
    await expect(
      service.generate({
        category: QuestionCategory.HLD,
        strategy: 'next',
        prompt: 'OAuth2 for mobile',
        difficulty: 'Hard',
      }),
    ).resolves.toMatchObject({ origin: 'ai_new' });

    expect(questionsService.create).toHaveBeenCalledWith(
      expect.objectContaining({ difficulty: Difficulty.HARD }),
    );
    delete process.env.OPENROUTER_API_KEY;
    global.fetch = originalFetch;
  });

  it('throws when LLM needed but API key missing', async () => {
    const repository = makeRepo();
    repository.query.mockResolvedValue([]);
    delete process.env.OPENROUTER_API_KEY;

    const service = new QuestionsAiService(repository as never, makeQuestionsService() as never);
    await expect(
      service.generate({ category: QuestionCategory.LLD, strategy: 'fresh' }),
    ).rejects.toBeInstanceOf(ServiceUnavailableException);
  });

  it('throws BadGateway when OpenRouter fails', async () => {
    const repository = makeRepo();
    repository.query.mockResolvedValue([]);
    process.env.OPENROUTER_API_KEY = 'k';
    global.fetch = jest.fn().mockResolvedValue({ ok: false, status: 502, text: async () => 'err' }) as never;

    const service = new QuestionsAiService(repository as never, makeQuestionsService() as never);
    await expect(service.generate({ category: QuestionCategory.DB, strategy: 'fresh' })).rejects.toBeInstanceOf(
      BadGatewayException,
    );
    delete process.env.OPENROUTER_API_KEY;
    global.fetch = originalFetch;
  });

  it('throws BadRequest when model JSON is invalid', async () => {
    const repository = makeRepo();
    repository.query.mockResolvedValue([]);
    process.env.OPENROUTER_API_KEY = 'k';
    global.fetch = jest.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ choices: [{ message: { content: 'not json' } }] }),
    }) as never;

    const service = new QuestionsAiService(repository as never, makeQuestionsService() as never);
    await expect(service.generate({ category: QuestionCategory.TD, strategy: 'fresh' })).rejects.toBeInstanceOf(
      BadRequestException,
    );
    delete process.env.OPENROUTER_API_KEY;
    global.fetch = originalFetch;
  });

  it('falls back to LLM when pool is empty (strategy next)', async () => {
    const repository = makeRepo();
    repository.query.mockResolvedValue([]);
    const questionsService = makeQuestionsService();
    process.env.OPENROUTER_API_KEY = 'k';

    const body = {
      id: '',
      title: 'From markdown',
      category: 'HLD',
      difficulty: 'Easy',
      customTopLevel: 'merged',
      config: { description: 'x' },
    };

    global.fetch = jest.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        choices: [
          {
            message: {
              content: `\`\`\`json\n${JSON.stringify(body)}\n\`\`\``,
            },
          },
        ],
      }),
    }) as never;

    const saved = { ...poolRow, id: 'ai_generated_id', title: 'From markdown' };
    questionsService.create.mockResolvedValue(saved);

    const service = new QuestionsAiService(repository as never, questionsService as never);
    await expect(
      service.generate({
        category: QuestionCategory.HLD,
        strategy: 'next',
        excludeQuestionIds: ['a'],
        avoidTitles: ['Old'],
      }),
    ).resolves.toMatchObject({ origin: 'ai_new' });

    expect(repository.query).toHaveBeenCalled();
    const [sql, params] = repository.query.mock.calls[0] as [string, unknown[]];
    expect(sql).toContain('NOT IN');
    expect(sql).toContain('title NOT IN');
    expect(params).toEqual([QuestionCategory.HLD, 'ai_generated', 'a', 'Old']);
    expect(questionsService.create).toHaveBeenCalledWith(
      expect.objectContaining({
        title: 'From markdown',
        difficulty: Difficulty.EASY,
        config: expect.objectContaining({ customTopLevel: 'merged', source: 'ai_generated' }),
      }),
    );

    delete process.env.OPENROUTER_API_KEY;
    global.fetch = originalFetch;
  });

  it('parses JSON embedded in prose', async () => {
    const repository = makeRepo();
    repository.query.mockResolvedValue([]);
    process.env.OPENROUTER_API_KEY = 'k';
    const questionsService = makeQuestionsService();

    global.fetch = jest.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        choices: [
          {
            message: {
              content: 'Here:\n{"id":"emb","title":"E","category":"LLD","difficulty":"Medium","config":{}}\nok',
            },
          },
        ],
      }),
    }) as never;

    questionsService.create.mockResolvedValue({ ...poolRow, id: 'emb' });

    const service = new QuestionsAiService(repository as never, questionsService as never);
    await expect(service.generate({ category: QuestionCategory.LLD, strategy: 'fresh' })).resolves.toMatchObject({
      origin: 'ai_new',
    });
    delete process.env.OPENROUTER_API_KEY;
    global.fetch = originalFetch;
  });

  it('uses fallback difficulty when model returns unknown difficulty', async () => {
    const repository = makeRepo();
    repository.query.mockResolvedValue([]);
    process.env.OPENROUTER_API_KEY = 'k';
    const questionsService = makeQuestionsService();

    global.fetch = jest.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        choices: [
          {
            message: {
              content: JSON.stringify({
                id: 'd1',
                title: 'T',
                category: 'HLD',
                difficulty: 'UltraMega',
                config: {},
              }),
            },
          },
        ],
      }),
    }) as never;

    questionsService.create.mockImplementation(async (dto) => ({ ...poolRow, ...dto }));

    const service = new QuestionsAiService(repository as never, questionsService as never);
    await service.generate({ category: QuestionCategory.HLD, strategy: 'fresh' });
    expect(questionsService.create).toHaveBeenCalledWith(
      expect.objectContaining({ difficulty: Difficulty.MEDIUM }),
    );

    delete process.env.OPENROUTER_API_KEY;
    global.fetch = originalFetch;
  });

  it('uses fallback category when model returns unknown category', async () => {
    const repository = makeRepo();
    repository.query.mockResolvedValue([]);
    process.env.OPENROUTER_API_KEY = 'k';
    const questionsService = makeQuestionsService();

    global.fetch = jest.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        choices: [
          {
            message: {
              content: JSON.stringify({
                id: 'x',
                title: 'T',
                category: 'INVALID',
                difficulty: 'Hard',
                config: {},
              }),
            },
          },
        ],
      }),
    }) as never;

    questionsService.create.mockImplementation(async (dto) => ({ ...poolRow, ...dto }));

    const service = new QuestionsAiService(repository as never, questionsService as never);
    await service.generate({ category: QuestionCategory.STAR, strategy: 'fresh' });
    expect(questionsService.create).toHaveBeenCalledWith(expect.objectContaining({ category: QuestionCategory.STAR }));

    delete process.env.OPENROUTER_API_KEY;
    global.fetch = originalFetch;
  });

  it('throws BadRequest when only invalid brace-wrapped fragment exists', async () => {
    const repository = makeRepo();
    repository.query.mockResolvedValue([]);
    process.env.OPENROUTER_API_KEY = 'k';
    global.fetch = jest.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        choices: [{ message: { content: '{ this is not : valid json }' } }],
      }),
    }) as never;

    const service = new QuestionsAiService(repository as never, makeQuestionsService() as never);
    await expect(service.generate({ category: QuestionCategory.HLD, strategy: 'fresh' })).rejects.toBeInstanceOf(
      BadRequestException,
    );
    delete process.env.OPENROUTER_API_KEY;
    global.fetch = originalFetch;
  });

  it('survives OpenRouter error body read failure', async () => {
    const repository = makeRepo();
    repository.query.mockResolvedValue([]);
    process.env.OPENROUTER_API_KEY = 'k';
    global.fetch = jest.fn().mockResolvedValue({
      ok: false,
      status: 500,
      text: async () => {
        throw new Error('read failed');
      },
    }) as never;

    const service = new QuestionsAiService(repository as never, makeQuestionsService() as never);
    await expect(service.generate({ category: QuestionCategory.HLD, strategy: 'fresh' })).rejects.toBeInstanceOf(
      BadGatewayException,
    );
    delete process.env.OPENROUTER_API_KEY;
    global.fetch = originalFetch;
  });

  it('uses OPENROUTER_AI_QUESTIONS_MODEL and rich prompt hints', async () => {
    const repository = makeRepo();
    repository.query.mockResolvedValue([]);
    process.env.OPENROUTER_API_KEY = 'k';
    process.env.OPENROUTER_AI_QUESTIONS_MODEL = 'custom/model';
    const questionsService = makeQuestionsService();
    const fetchMock = jest.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        choices: [
          {
            message: {
              content:
                '{"id":"raw","title":"Raw JSON","category":"HLD","difficulty":"easy","config":null,"extraField":1}',
            },
          },
        ],
      }),
    });
    global.fetch = fetchMock as typeof fetch;

    questionsService.create.mockImplementation(async (dto) => ({ ...poolRow, ...dto }));

    const service = new QuestionsAiService(repository as never, questionsService as never);
    await service.generate({
      category: QuestionCategory.HLD,
      strategy: 'fresh',
      targetLevel: 'Staff',
      preferDifficulty: 'Hard',
      recentAverageScore: 72,
      prompt: 'Focus on caching',
      difficulty: 'Easy',
    });

    expect(fetchMock).toHaveBeenCalled();
    const [, init] = (fetchMock as jest.Mock).mock.calls[0] as [string, RequestInit];
    const body = JSON.parse(init.body as string);
    expect(body.model).toBe('custom/model');
    const userContent = body.messages[0].content as string;
    expect(userContent).toContain('Staff');
    expect(userContent).toContain('Hard');
    expect(userContent).toContain('72/100');
    expect(userContent).toContain('unknown');
    expect(userContent).toContain('Author brief');
    expect(userContent).toContain('Difficulty must be: Easy');

    expect(questionsService.create).toHaveBeenCalledWith(
      expect.objectContaining({
        difficulty: Difficulty.EASY,
        config: expect.objectContaining({ extraField: 1, source: 'ai_generated' }),
      }),
    );

    delete process.env.OPENROUTER_API_KEY;
    delete process.env.OPENROUTER_AI_QUESTIONS_MODEL;
    global.fetch = originalFetch;
  });

  it('treats missing choices as empty content', async () => {
    const repository = makeRepo();
    repository.query.mockResolvedValue([]);
    process.env.OPENROUTER_API_KEY = 'k';
    global.fetch = jest.fn().mockResolvedValue({
      ok: true,
      json: async () => ({}),
    }) as never;

    const service = new QuestionsAiService(repository as never, makeQuestionsService() as never);
    await expect(service.generate({ category: QuestionCategory.HLD, strategy: 'fresh' })).rejects.toBeInstanceOf(
      BadRequestException,
    );
    delete process.env.OPENROUTER_API_KEY;
    global.fetch = originalFetch;
  });
});
