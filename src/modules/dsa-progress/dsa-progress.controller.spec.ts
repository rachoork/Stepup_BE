import { DsaProgressController } from './dsa-progress.controller';

describe('DsaProgressController', () => {
  const auth = { id: '11111111-1111-1111-1111-111111111111', email: 'a@b.com' };
  const service = {
    upsert: jest.fn(),
    listByUser: jest.fn(),
  };
  const controller = new DsaProgressController(service as never);

  beforeEach(() => jest.clearAllMocks());

  it('upserts progress and defaults notes', async () => {
    const dto = {
      userId: '11111111-1111-1111-1111-111111111111',
      questionId: 'q1',
      completed: true,
    };
    service.upsert.mockResolvedValue({ id: 'd1' });
    await expect(controller.upsert(auth, dto)).resolves.toEqual({ id: 'd1' });
    expect(service.upsert).toHaveBeenCalledWith({ ...dto, notes: '' });
  });

  it('lists progress by user', async () => {
    service.listByUser.mockResolvedValue([{ id: 'd1' }]);
    await expect(controller.listByUser(auth, auth.id)).resolves.toEqual([{ id: 'd1' }]);
  });
});
