import { StreaksController } from './streaks.controller';

describe('StreaksController', () => {
  const auth = { id: '11111111-1111-1111-1111-111111111111', email: 'a@b.com' };
  const service = {
    upsert: jest.fn(),
    getByUser: jest.fn(),
  };
  const controller = new StreaksController(service as never);

  beforeEach(() => jest.clearAllMocks());

  it('upserts streak and maps nullable date', async () => {
    service.upsert.mockResolvedValue({ userId: 'u1' });
    await expect(
      controller.upsert(auth, {
        userId: '11111111-1111-1111-1111-111111111111',
        currentStreak: 1,
        longestStreak: 2,
        totalSessions: 3,
      }),
    ).resolves.toEqual({ userId: 'u1' });

    expect(service.upsert).toHaveBeenCalledWith({
      userId: '11111111-1111-1111-1111-111111111111',
      currentStreak: 1,
      longestStreak: 2,
      totalSessions: 3,
      lastPracticeDate: null,
    });
  });

  it('gets streak by user', async () => {
    service.getByUser.mockResolvedValue({ userId: 'u1' });
    await expect(controller.getByUser(auth, auth.id)).resolves.toEqual({ userId: 'u1' });
  });
});
