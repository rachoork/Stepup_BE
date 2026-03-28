import { SettingsController } from './settings.controller';

describe('SettingsController', () => {
  const auth = { id: '11111111-1111-1111-1111-111111111111', email: 'a@b.com' };
  const service = {
    upsert: jest.fn(),
    getByUser: jest.fn(),
  };
  const controller = new SettingsController(service as never);

  beforeEach(() => jest.clearAllMocks());

  it('upserts settings and maps nullable api key', async () => {
    service.upsert.mockResolvedValue({ userId: 'u1' });
    await expect(
      controller.upsert(auth, {
        userId: '11111111-1111-1111-1111-111111111111',
        theme: 'dark',
        model: 'm1',
        targetLevel: 'Staff',
      }),
    ).resolves.toEqual({ userId: 'u1' });

    expect(service.upsert).toHaveBeenCalledWith({
      userId: '11111111-1111-1111-1111-111111111111',
      theme: 'dark',
      apiKey: null,
      model: 'm1',
      targetLevel: 'Staff',
      customModel: null,
      useCustomModel: undefined,
      aiProvider: undefined,
    });
  });

  it('gets settings by user', async () => {
    service.getByUser.mockResolvedValue({ userId: 'u1' });
    await expect(controller.getByUser(auth, auth.id)).resolves.toEqual({ userId: 'u1' });
  });
});
