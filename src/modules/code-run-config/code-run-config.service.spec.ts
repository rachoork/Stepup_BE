import { CodeRunConfigService } from './code-run-config.service';

describe('CodeRunConfigService', () => {
  const makeRepo = () => ({
    findOne: jest.fn(),
    save: jest.fn(),
    create: jest.fn((x) => x),
  });

  it('upserts config', async () => {
    const repo = makeRepo();
    repo.findOne.mockResolvedValueOnce(null).mockResolvedValueOnce({ userId: 'u1' });
    repo.save.mockResolvedValue({ userId: 'u1' });
    const service = new CodeRunConfigService(repo as never);
    await expect(service.upsert({ userId: 'u1', preferredLanguage: 'python' })).resolves.toEqual({
      userId: 'u1',
    });
  });

  it('updates existing config', async () => {
    const repo = makeRepo();
    repo.findOne.mockResolvedValue({ userId: 'u1', preferredLanguage: 'js' });
    repo.save.mockImplementation(async (x) => x);
    const service = new CodeRunConfigService(repo as never);
    const updated = await service.upsert({ userId: 'u1', preferredLanguage: 'python' });
    expect(updated.preferredLanguage).toBe('python');
  });

  it('gets config by user', async () => {
    const repo = makeRepo();
    repo.findOne.mockResolvedValue({ userId: 'u1' });
    const service = new CodeRunConfigService(repo as never);
    await expect(service.getByUser('u1')).resolves.toEqual({ userId: 'u1' });
  });
});
