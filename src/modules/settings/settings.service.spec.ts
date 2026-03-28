import { SettingsService } from './settings.service';

describe('SettingsService', () => {
  const makeRepository = () => ({
    upsert: jest.fn(),
    findOneByOrFail: jest.fn(),
    findOne: jest.fn(),
  });

  it('upserts settings', async () => {
    const repository = makeRepository();
    repository.upsert.mockResolvedValue(undefined);
    repository.findOneByOrFail.mockResolvedValue({ userId: 'u1', theme: 'dark' });
    const service = new SettingsService(repository as never);

    const result = await service.upsert({
      userId: 'u1',
      theme: 'dark',
      apiKey: null,
      model: 'gpt',
      targetLevel: 'Staff',
    });
    expect(result.theme).toBe('dark');
    expect(repository.upsert).toHaveBeenCalled();
  });

  it('gets settings by user', async () => {
    const repository = makeRepository();
    repository.findOne.mockResolvedValue({ userId: 'u1' });
    const service = new SettingsService(repository as never);
    await expect(service.getByUser('u1')).resolves.toEqual({ userId: 'u1' });
  });

  it('applies defaults when fields are missing', async () => {
    const repository = makeRepository();
    repository.upsert.mockResolvedValue(undefined);
    repository.findOneByOrFail.mockResolvedValue({ userId: 'u1', theme: 'light' });
    const service = new SettingsService(repository as never);
    await expect(service.upsert({ userId: 'u1' })).resolves.toEqual({ userId: 'u1', theme: 'light' });
  });
});
