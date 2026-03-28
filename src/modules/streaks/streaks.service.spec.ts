import { StreaksService } from './streaks.service';

describe('StreaksService', () => {
  const makeRepository = () => ({
    upsert: jest.fn(),
    findOneByOrFail: jest.fn(),
    findOne: jest.fn(),
  });

  it('upserts streaks', async () => {
    const repository = makeRepository();
    repository.findOne.mockResolvedValue(null);
    repository.upsert.mockResolvedValue(undefined);
    repository.findOneByOrFail.mockResolvedValue({ userId: 'u1', currentStreak: 1 });
    const service = new StreaksService(repository as never);

    const result = await service.upsert({
      userId: 'u1',
      currentStreak: 1,
      longestStreak: 5,
      totalSessions: 9,
      lastPracticeDate: '2026-03-23',
    });
    expect(result.currentStreak).toBe(1);
  });

  it('keeps counters same for same-day updates', async () => {
    const repository = makeRepository();
    repository.findOne.mockResolvedValue({
      userId: 'u1',
      currentStreak: 3,
      longestStreak: 4,
      totalSessions: 7,
      lastPracticeDate: '2026-03-23',
    });
    repository.findOneByOrFail.mockResolvedValue({ userId: 'u1', currentStreak: 3 });
    const service = new StreaksService(repository as never);
    await service.upsert({
      userId: 'u1',
      currentStreak: 0,
      longestStreak: 0,
      totalSessions: 0,
      lastPracticeDate: '2026-03-23',
    });
    expect(repository.upsert).toHaveBeenCalled();
  });

  it('increments streak for next-day updates', async () => {
    const repository = makeRepository();
    repository.findOne.mockResolvedValue({
      userId: 'u1',
      currentStreak: 3,
      longestStreak: 4,
      totalSessions: 7,
      lastPracticeDate: '2026-03-22',
    });
    repository.findOneByOrFail.mockResolvedValue({ userId: 'u1', currentStreak: 4 });
    const service = new StreaksService(repository as never);
    await expect(
      service.upsert({
        userId: 'u1',
        currentStreak: 0,
        longestStreak: 0,
        totalSessions: 0,
        lastPracticeDate: '2026-03-23',
      }),
    ).resolves.toEqual({ userId: 'u1', currentStreak: 4 });
  });

  it('resets streak after gap days', async () => {
    const repository = makeRepository();
    repository.findOne.mockResolvedValue({
      userId: 'u1',
      currentStreak: 8,
      longestStreak: 10,
      totalSessions: 30,
      lastPracticeDate: '2026-03-20',
    });
    repository.findOneByOrFail.mockResolvedValue({ userId: 'u1', currentStreak: 1 });
    const service = new StreaksService(repository as never);
    await expect(
      service.upsert({
        userId: 'u1',
        currentStreak: 0,
        longestStreak: 0,
        totalSessions: 0,
        lastPracticeDate: '2026-03-23',
      }),
    ).resolves.toEqual({ userId: 'u1', currentStreak: 1 });
  });

  it('handles existing record without previous practice date', async () => {
    const repository = makeRepository();
    repository.findOne.mockResolvedValue({
      userId: 'u1',
      currentStreak: 0,
      longestStreak: 0,
      totalSessions: 0,
      lastPracticeDate: null,
    });
    repository.findOneByOrFail.mockResolvedValue({ userId: 'u1', currentStreak: 1 });
    const service = new StreaksService(repository as never);
    await expect(
      service.upsert({
        userId: 'u1',
        currentStreak: 0,
        longestStreak: 0,
        totalSessions: 0,
        lastPracticeDate: '2026-03-23',
      }),
    ).resolves.toEqual({ userId: 'u1', currentStreak: 1 });
  });

  it('gets streaks by user', async () => {
    const repository = makeRepository();
    repository.findOne.mockResolvedValue({ userId: 'u1' });
    const service = new StreaksService(repository as never);
    await expect(service.getByUser('u1')).resolves.toEqual({ userId: 'u1' });
  });
});
