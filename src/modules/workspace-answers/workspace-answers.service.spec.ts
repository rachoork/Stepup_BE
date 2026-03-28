import { QuestionCategory } from '../../common/enums';
import { WorkspaceAnswersService } from './workspace-answers.service';

describe('WorkspaceAnswersService', () => {
  const makeRepository = () => ({
    findOne: jest.fn(),
    save: jest.fn(),
    create: jest.fn(),
    find: jest.fn(),
  });

  it('updates existing workspace answer', async () => {
    const repository = makeRepository();
    repository.findOne.mockResolvedValue({
      userId: 'u1',
      questionId: 'q1',
      category: QuestionCategory.HLD,
      answers: {},
    });
    repository.save.mockImplementation(async (x) => x);
    const service = new WorkspaceAnswersService(repository as never);

    const result = await service.upsert({
      userId: 'u1',
      questionId: 'q1',
      category: QuestionCategory.DB,
      answers: { key: 'value' },
    });

    expect(result.category).toBe(QuestionCategory.DB);
  });

  it('creates new workspace answer when missing', async () => {
    const repository = makeRepository();
    repository.findOne.mockResolvedValue(null);
    repository.create.mockImplementation((x) => x);
    repository.save.mockImplementation(async (x) => x);
    const service = new WorkspaceAnswersService(repository as never);

    const result = await service.upsert({
      userId: 'u1',
      questionId: 'q2',
      category: QuestionCategory.LLD,
      answers: { a: 1 },
    });
    expect(result.questionId).toBe('q2');
  });

  it('lists by user', async () => {
    const repository = makeRepository();
    repository.find.mockResolvedValue([{ id: 'w1' }]);
    const service = new WorkspaceAnswersService(repository as never);
    await expect(service.listByUser('u1')).resolves.toHaveLength(1);
  });

  it('gets one by question', async () => {
    const repository = makeRepository();
    repository.findOne.mockResolvedValue({ id: 'w1' });
    const service = new WorkspaceAnswersService(repository as never);
    await expect(service.getByQuestion('u1', 'q1')).resolves.toEqual({ id: 'w1' });
  });
});
