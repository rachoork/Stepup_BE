import { AdminService } from './admin.service';

describe('AdminService', () => {
  const user = { id: 'u1', email: 'admin@example.com' };

  const makeDeps = () => {
    const dataSource = { query: jest.fn() };
    const auditLogRepository = {
      create: jest.fn((x) => x),
      save: jest.fn().mockResolvedValue(undefined),
    };
    const service = new AdminService(dataSource as never, auditLogRepository as never);
    return { service, dataSource, auditLogRepository };
  };

  it('returns overview', async () => {
    const { service, dataSource } = makeDeps();
    dataSource.query
      .mockResolvedValueOnce([{ value: 10 }])
      .mockResolvedValueOnce([{ value: 5 }])
      .mockResolvedValueOnce([{ value: 20 }])
      .mockResolvedValueOnce([{ value: 30 }])
      .mockResolvedValueOnce([{ value: 40 }])
      .mockResolvedValueOnce([{ '?column?': 1 }]);
    const result = await service.overview(user);
    expect(result.totalUsers).toBe(10);
    expect(result.health).toEqual({ db: 'ok', status: 'ready' });
  });

  it('returns traffic timeseries', async () => {
    const { service, dataSource } = makeDeps();
    dataSource.query.mockResolvedValue([{ date: '2026-03-01', sessions: 1, submissions: 2 }]);
    const result = await service.traffic(user, '2026-03-01', '2026-03-31', 'day');
    expect(result).toHaveLength(1);
  });

  it('returns question interest', async () => {
    const { service, dataSource } = makeDeps();
    dataSource.query.mockResolvedValue([{ questionId: 'q1', interactions: 12 }]);
    const result = await service.questionInterest(user, '2026-03-01', '2026-03-31', 10);
    expect(result[0].questionId).toBe('q1');
  });

  it('returns user usage paginated list', async () => {
    const { service, dataSource } = makeDeps();
    dataSource.query.mockResolvedValue([{ id: 'u1', submissions: 4 }]);
    const result = await service.usersUsage(user, '2026-03-01', '2026-03-31', 1, 50);
    expect(result[0].id).toBe('u1');
  });

  it('returns funnel counts', async () => {
    const { service, dataSource } = makeDeps();
    dataSource.query.mockResolvedValueOnce([{ value: 11 }]).mockResolvedValueOnce([{ value: 9 }]);
    const result = await service.funnel(user, '2026-03-01', '2026-03-31');
    expect(result).toEqual({ draft: 11, validated: 9, submitted: 9 });
  });

  it('returns category breakdown', async () => {
    const { service, dataSource } = makeDeps();
    dataSource.query.mockResolvedValue([{ category: 'HLD', interactions: 3 }]);
    const result = await service.categoryBreakdown(user, '2026-03-01', '2026-03-31');
    expect(result[0].category).toBe('HLD');
  });

  it('exports users CSV', async () => {
    const { service, dataSource } = makeDeps();
    dataSource.query.mockResolvedValue([{ id: 'u1', email: 'a@b.com' }]);
    const csv = await service.exportData(user, 'users', '2026-03-01', '2026-03-31');
    expect(csv).toContain('id,email');
  });

  it('exports CSV with empty string for undefined cells', async () => {
    const { service, dataSource } = makeDeps();
    dataSource.query.mockResolvedValue([{ id: 'u1', email: undefined }]);
    const csv = await service.exportData(user, 'users', '2026-03-01', '2026-03-31');
    expect(csv.split('\n')[1]).toContain('""');
  });

  it('exports traffic CSV', async () => {
    const { service, dataSource } = makeDeps();
    dataSource.query.mockResolvedValue([{ date: '2026-03-01', sessions: 1, submissions: 1 }]);
    const csv = await service.exportData(user, 'traffic', '2026-03-01', '2026-03-31');
    expect(csv).toContain('date,sessions,submissions');
  });

  it('exports questions CSV', async () => {
    const { service, dataSource } = makeDeps();
    dataSource.query.mockResolvedValue([{ questionId: 'q1', title: 'T', interactions: 1 }]);
    const csv = await service.exportData(user, 'questions', '2026-03-01', '2026-03-31');
    expect(csv).toContain('questionId,title,interactions');
  });

  it('returns empty CSV when no rows', async () => {
    const { service, dataSource } = makeDeps();
    dataSource.query.mockResolvedValue([]);
    const csv = await service.exportData(user, 'questions', '2026-03-01', '2026-03-31');
    expect(csv).toBe('');
  });

  it('returns errors aggregation', async () => {
    const { service, dataSource } = makeDeps();
    dataSource.query.mockResolvedValue([{ endpoint: '/admin/overview', failures: 1 }]);
    const result = await service.errors(user, '2026-03-01', '2026-03-31');
    expect(result[0].endpoint).toBe('/admin/overview');
  });

  it('returns code run metrics', async () => {
    const { service, dataSource } = makeDeps();
    dataSource.query.mockResolvedValueOnce([{ value: 7 }]).mockResolvedValueOnce([{ value: 3 }]);
    await expect(service.codeRunMetrics(user, '2026-03-01', '2026-03-31')).resolves.toEqual({
      totalRuns: 7,
      successRuns: 3,
    });
  });

  it('treats empty scalar result as zero in code run metrics', async () => {
    const { service, dataSource } = makeDeps();
    dataSource.query.mockResolvedValueOnce([]).mockResolvedValueOnce([{ value: 4 }]);
    await expect(service.codeRunMetrics(user, '2026-03-01', '2026-03-31')).resolves.toEqual({
      totalRuns: 0,
      successRuns: 4,
    });
  });

  it('returns code run question interest', async () => {
    const { service, dataSource } = makeDeps();
    dataSource.query.mockResolvedValue([{ questionId: 'q1', runs: 2 }]);
    await expect(service.codeRunQuestionInterest(user, '2026-03-01', '2026-03-31')).resolves.toEqual([
      { questionId: 'q1', runs: 2 },
    ]);
  });

  it('returns code run language breakdown', async () => {
    const { service, dataSource } = makeDeps();
    dataSource.query.mockResolvedValue([{ language: 'python', runs: 5 }]);
    await expect(service.codeRunLanguageBreakdown(user, '2026-03-01', '2026-03-31')).resolves.toEqual([
      { language: 'python', runs: 5 },
    ]);
  });

  it('returns code run errors', async () => {
    const { service, dataSource } = makeDeps();
    dataSource.query.mockResolvedValue([{ error: 'runtime', count: 2 }]);
    await expect(service.codeRunErrors(user, '2026-03-01', '2026-03-31')).resolves.toEqual([
      { error: 'runtime', count: 2 },
    ]);
  });

  it('returns not_ready health when db query fails', async () => {
    const { service, dataSource } = makeDeps();
    dataSource.query
      .mockResolvedValueOnce([{ value: 1 }])
      .mockResolvedValueOnce([{ value: 1 }])
      .mockResolvedValueOnce([{ value: 1 }])
      .mockResolvedValueOnce([{ value: 1 }])
      .mockResolvedValueOnce([{ value: 1 }])
      .mockRejectedValueOnce(new Error('db down'));
    const result = await service.overview(user);
    expect(result.health).toEqual({ db: 'failed', status: 'not_ready' });
  });
});
