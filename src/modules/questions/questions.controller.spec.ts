import { Difficulty, QuestionCategory } from '../../common/enums';
import { GenerateAiQuestionDto } from './dto/generate-ai-question.dto';
import { QuestionsController } from './questions.controller';

const authUser = { id: '11111111-1111-1111-1111-111111111111', email: 't@t.com' };

describe('QuestionsController', () => {
  const service = {
    create: jest.fn(),
    findAll: jest.fn(),
    findOneOrThrow: jest.fn(),
  };
  const questionsAiService = { generate: jest.fn() };
  const controller = new QuestionsController(service as never, questionsAiService as never);

  beforeEach(() => jest.clearAllMocks());

  it('creates question via service', async () => {
    const dto = {
      id: 'q1',
      title: 'T',
      category: QuestionCategory.HLD,
      difficulty: Difficulty.EASY,
      config: {},
    };
    service.create.mockResolvedValue(dto);
    await expect(controller.create(dto)).resolves.toEqual(dto);
  });

  it('lists questions', async () => {
    service.findAll.mockResolvedValue([[{ id: 'q1' }], 1]);
    await expect(controller.findAll()).resolves.toMatchObject({
      items: [{ id: 'q1' }],
      total: 1,
    });
  });

  it('gets one question', async () => {
    service.findOneOrThrow.mockResolvedValue({ id: 'q2' });
    await expect(controller.findOne('q2')).resolves.toEqual({ id: 'q2' });
    expect(service.findOneOrThrow).toHaveBeenCalledWith('q2');
  });

  it('delegates POST ai/generate to QuestionsAiService', async () => {
    const dto: GenerateAiQuestionDto = { category: QuestionCategory.HLD, strategy: 'next' };
    const out = { origin: 'shared_pool' as const, question: { id: 'x' } };
    questionsAiService.generate.mockResolvedValue(out);
    await expect(controller.generateAiQuestion(authUser, dto)).resolves.toEqual(out);
    expect(questionsAiService.generate).toHaveBeenCalledWith(
      expect.objectContaining({ category: QuestionCategory.HLD, strategy: 'next' }),
    );
  });

  it('delegates POST ai/next to QuestionsAiService', async () => {
    const dto: GenerateAiQuestionDto = { category: QuestionCategory.LLD, strategy: 'fresh' };
    const out = { origin: 'ai_new' as const, question: { id: 'y' } };
    questionsAiService.generate.mockResolvedValue(out);
    await expect(controller.generateAiQuestionNext(authUser, dto)).resolves.toEqual(out);
    expect(questionsAiService.generate).toHaveBeenCalledWith(
      expect.objectContaining({ category: QuestionCategory.LLD, strategy: 'fresh' }),
    );
  });
});
