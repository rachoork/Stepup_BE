import { CodeSnapshotsService } from './code-snapshots.service';

describe('CodeSnapshotsService', () => {
  const makeRepo = () => ({
    findOne: jest.fn(),
    save: jest.fn(),
    create: jest.fn((x) => x),
    find: jest.fn(),
  });

  it('upserts snapshot', async () => {
    const repo = makeRepo();
    repo.findOne.mockResolvedValue(null);
    repo.save.mockResolvedValue({ id: 'c1' });
    const service = new CodeSnapshotsService(repo as never);
    await expect(
      service.upsert({ userId: 'u1', questionId: 'q1', language: 'ts', code: 'x' }),
    ).resolves.toEqual({ id: 'c1' });
  });

  it('updates existing snapshot', async () => {
    const repo = makeRepo();
    repo.findOne.mockResolvedValue({ id: 'c1', code: 'old', metadata: {} });
    repo.save.mockImplementation(async (x) => x);
    const service = new CodeSnapshotsService(repo as never);
    const updated = await service.upsert({ userId: 'u1', questionId: 'q1', language: 'ts', code: 'new' });
    expect(updated.code).toBe('new');
  });

  it('lists snapshots by user', async () => {
    const repo = makeRepo();
    repo.find.mockResolvedValue([{ id: 'c1' }]);
    const service = new CodeSnapshotsService(repo as never);
    await expect(service.listByUser('u1')).resolves.toEqual([{ id: 'c1' }]);
  });
});
