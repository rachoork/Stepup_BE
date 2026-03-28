import { SubmissionsController } from './submissions.controller';

describe('SubmissionsController', () => {
  const auth = { id: '11111111-1111-1111-1111-111111111111', email: 'a@b.com' };
  const service = {
    create: jest.fn(),
    listByUser: jest.fn(),
    remove: jest.fn(),
  };
  const controller = new SubmissionsController(service as never);

  beforeEach(() => jest.clearAllMocks());

  it('creates submission', async () => {
    const dto = {
      userId: '11111111-1111-1111-1111-111111111111',
      questionId: 'q1',
      answers: {},
      validationSummary: [],
      score: 80,
    };
    service.create.mockResolvedValue({ id: 's1' });
    await expect(controller.create(auth, dto)).resolves.toEqual({ id: 's1' });
    expect(service.create).toHaveBeenCalledWith(dto);
  });

  it('lists submissions by user', async () => {
    service.listByUser.mockResolvedValue([[{ id: 's1' }], 1]);
    await expect(controller.listByUser(auth, auth.id, 1, 50)).resolves.toMatchObject({
      items: [{ id: 's1' }],
      total: 1,
      page: 1,
      pageSize: 50,
    });
  });
});
