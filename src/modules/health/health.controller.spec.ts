import { HealthController } from './health.controller';

describe('HealthController', () => {
  const dataSource = { query: jest.fn() };

  it('returns healthy status', () => {
    const controller = new HealthController(dataSource as never);
    const result = controller.check();

    expect(result.status).toBe('ok');
    expect(new Date(result.timestamp).toString()).not.toBe('Invalid Date');
  });

  it('returns ready when db is healthy', async () => {
    dataSource.query.mockResolvedValue([1]);
    process.env.OPENROUTER_API_KEY = 'k';
    const controller = new HealthController(dataSource as never);
    await expect(controller.readiness()).resolves.toMatchObject({
      status: 'ready',
      checks: { db: 'ok', aiProvider: 'configured' },
    });
    delete process.env.OPENROUTER_API_KEY;
  });

  it('marks ai provider not_configured when key absent but db ok', async () => {
    dataSource.query.mockResolvedValue([1]);
    delete process.env.OPENROUTER_API_KEY;
    const controller = new HealthController(dataSource as never);
    await expect(controller.readiness()).resolves.toMatchObject({
      status: 'ready',
      checks: { db: 'ok', aiProvider: 'not_configured' },
    });
  });

  it('returns not_ready when db check fails', async () => {
    dataSource.query.mockRejectedValue(new Error('db down'));
    const controller = new HealthController(dataSource as never);
    await expect(controller.readiness()).resolves.toMatchObject({
      status: 'not_ready',
      checks: { db: 'failed' },
    });
  });

  it('includes aiProvider on not_ready when OpenRouter key is set', async () => {
    dataSource.query.mockRejectedValue(new Error('db down'));
    process.env.OPENROUTER_API_KEY = 'k';
    const controller = new HealthController(dataSource as never);
    await expect(controller.readiness()).resolves.toMatchObject({
      status: 'not_ready',
      checks: { db: 'failed', aiProvider: 'configured' },
    });
    delete process.env.OPENROUTER_API_KEY;
  });
});
