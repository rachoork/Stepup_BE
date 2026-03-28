import { QuestionCategory } from '../../common/enums';
import { WorkspaceAnswersController } from './workspace-answers.controller';

describe('WorkspaceAnswersController', () => {
  const auth = { id: '11111111-1111-1111-1111-111111111111', email: 'a@b.com' };
  const service = {
    upsert: jest.fn(),
    listByUser: jest.fn(),
    getByQuestion: jest.fn(),
  };
  const controller = new WorkspaceAnswersController(service as never);

  beforeEach(() => jest.clearAllMocks());

  it('upserts workspace answer', async () => {
    const dto = {
      userId: '11111111-1111-1111-1111-111111111111',
      questionId: 'q1',
      category: QuestionCategory.DB,
      answers: { a: 1 },
    };
    service.upsert.mockResolvedValue({ id: 'w1' });
    await expect(controller.upsert(auth, dto)).resolves.toEqual({ id: 'w1' });
    expect(service.upsert).toHaveBeenCalledWith(dto);
  });

  it('lists workspace answers by user', async () => {
    service.listByUser.mockResolvedValue([{ id: 'w1' }]);
    await expect(controller.listByUser(auth, auth.id)).resolves.toEqual([{ id: 'w1' }]);
  });
});
