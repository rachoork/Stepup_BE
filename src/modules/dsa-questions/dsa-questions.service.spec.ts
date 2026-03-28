import { ILike } from 'typeorm';

import { DsaQuestionsService } from './dsa-questions.service';

describe('DsaQuestionsService', () => {
  const makeRepo = () => ({
    findAndCount: jest.fn(),
  });

  it('lists with pagination and filters', async () => {
    const repository = makeRepo();
    repository.findAndCount.mockResolvedValue([[{ id: '1' }], 1]);
    const service = new DsaQuestionsService(repository as never);

    await expect(
      service.list({
        page: 2,
        limit: 25,
        difficulty: 'Easy',
        q: 'Array',
      }),
    ).resolves.toEqual([[{ id: '1' }], 1]);

    expect(repository.findAndCount).toHaveBeenCalledWith({
      where: [{ difficulty: 'Easy', title: ILike('%Array%') }],
      order: { title: 'ASC' },
      skip: 25,
      take: 25,
    });
  });

  it('uses defaults when pagination is missing', async () => {
    const repository = makeRepo();
    repository.findAndCount.mockResolvedValue([[], 0]);
    const service = new DsaQuestionsService(repository as never);

    await expect(service.list({})).resolves.toEqual([[], 0]);
    expect(repository.findAndCount).toHaveBeenCalledWith({
      where: [{}],
      order: { title: 'ASC' },
      skip: 0,
      take: 100,
    });
  });
});
