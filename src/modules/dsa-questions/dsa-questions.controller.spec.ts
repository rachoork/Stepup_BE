import { DsaQuestionsController } from './dsa-questions.controller';

describe('DsaQuestionsController', () => {
  const service = { list: jest.fn() };
  const controller = new DsaQuestionsController(service as never);

  beforeEach(() => jest.clearAllMocks());

  it('lists DSA questions via service', async () => {
    service.list.mockResolvedValue([[{ id: '1' }], 1]);
    await expect(controller.list(1, 10, 'Easy', undefined, undefined, 'array')).resolves.toMatchObject({
      items: [{ id: '1' }],
      total: 1,
      page: 1,
      pageSize: 10,
    });
    expect(service.list).toHaveBeenCalledWith({
      page: 1,
      limit: 10,
      difficulty: 'Easy',
      topic: undefined,
      platform: undefined,
      q: 'array',
    });
  });
});
