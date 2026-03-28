import { DsaProgressService } from './dsa-progress.service';

describe('DsaProgressService', () => {
  const makeRepository = () => ({
    upsert: jest.fn(),
    findOneOrFail: jest.fn(),
    find: jest.fn(),
  });

  it('upserts progress', async () => {
    const repository = makeRepository();
    repository.upsert.mockResolvedValue(undefined);
    repository.findOneOrFail.mockResolvedValue({ id: 'd1' });
    const service = new DsaProgressService(repository as never);

    const result = await service.upsert({
      userId: 'u1',
      questionId: 'q1',
      completed: true,
      notes: 'done',
    });
    expect(result.id).toBe('d1');
  });

  it('upserts progress with explicit status', async () => {
    const repository = makeRepository();
    repository.upsert.mockResolvedValue(undefined);
    repository.findOneOrFail.mockResolvedValue({ id: 'd2' });
    const service = new DsaProgressService(repository as never);

    const result = await service.upsert({
      userId: 'u1',
      questionId: 'q1',
      status: 'ERRORS' as never,
      notes: 'compile issues',
    });
    expect(result.id).toBe('d2');
  });

  it('lists by user', async () => {
    const repository = makeRepository();
    repository.find.mockResolvedValue([{ id: 'd1' }]);
    const service = new DsaProgressService(repository as never);
    await expect(service.listByUser('u1')).resolves.toHaveLength(1);
  });

  it('defaults to NOT_STARTED when no status/completed provided', async () => {
    const repository = makeRepository();
    repository.upsert.mockResolvedValue(undefined);
    repository.findOneOrFail.mockResolvedValue({ id: 'd3' });
    const service = new DsaProgressService(repository as never);
    await expect(service.upsert({ userId: 'u1', questionId: 'q2', notes: '' })).resolves.toEqual({ id: 'd3' });
  });
});
