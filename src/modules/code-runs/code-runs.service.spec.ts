import { CodeRunsService } from './code-runs.service';

describe('CodeRunsService', () => {
  afterEach(() => {
    delete process.env.JUDGE0_API_KEY;
    delete process.env.JUDGE0_API_HOST;
    jest.restoreAllMocks();
  });

  const makeRepo = () => ({
    save: jest.fn(),
    create: jest.fn((x) => x),
    findOne: jest.fn(),
  });

  const makeLanguageRepo = () => ({
    query: jest.fn(),
  });

  it('creates mock run when judge key missing', async () => {
    delete process.env.JUDGE0_API_KEY;
    const repo = makeRepo();
    const languageRepo = makeLanguageRepo();
    repo.save.mockImplementation(async (x) => ({ id: 'r1', ...x }));
    const service = new CodeRunsService(repo as never, languageRepo as never);
    const run = await service.createRun({
      userId: 'u1',
      questionId: 'q1',
      language: 'typescript',
      sourceCode: 'console.log(1)',
    });
    expect(run.id).toBe('r1');
    expect(run.provider).toBe('mock');
  });

  it('gets run by id', async () => {
    const repo = makeRepo();
    const languageRepo = makeLanguageRepo();
    repo.findOne.mockResolvedValue({ id: 'r1' });
    const service = new CodeRunsService(repo as never, languageRepo as never);
    await expect(service.getRunById('r1', 'u1')).resolves.toEqual({ id: 'r1' });
  });

  it('throws for too large source code', async () => {
    const repo = makeRepo();
    const languageRepo = makeLanguageRepo();
    const service = new CodeRunsService(repo as never, languageRepo as never);
    await expect(
      service.createRun({
        userId: 'u1',
        questionId: 'q1',
        language: 'python',
        sourceCode: 'x'.repeat(100_001),
      }),
    ).rejects.toBeTruthy();
  });

  it('throws when run not found', async () => {
    const repo = makeRepo();
    const languageRepo = makeLanguageRepo();
    repo.findOne.mockResolvedValue(null);
    const service = new CodeRunsService(repo as never, languageRepo as never);
    await expect(service.getRunById('missing', 'u1')).rejects.toBeTruthy();
  });

  it('throws when judge host missing', async () => {
    process.env.JUDGE0_API_KEY = 'k';
    const repo = makeRepo();
    const languageRepo = makeLanguageRepo();
    const service = new CodeRunsService(repo as never, languageRepo as never);
    await expect(
      service.createRun({
        userId: 'u1',
        questionId: 'q1',
        language: 'python',
        sourceCode: 'print(1)',
      }),
    ).rejects.toBeTruthy();
  });

  it('throws when provider returns non-200', async () => {
    process.env.JUDGE0_API_KEY = 'k';
    process.env.JUDGE0_API_HOST = 'https://judge0.example.com';
    jest.spyOn(global, 'fetch').mockResolvedValue({ ok: false, status: 429 } as Response);
    const repo = makeRepo();
    const languageRepo = makeLanguageRepo();
    const service = new CodeRunsService(repo as never, languageRepo as never);
    await expect(
      service.createRun({
        userId: 'u1',
        questionId: 'q1',
        language: 'python',
        sourceCode: 'print(1)',
      }),
    ).rejects.toBeTruthy();
  });

  it('creates provider run for javascript', async () => {
    process.env.JUDGE0_API_KEY = 'k';
    process.env.JUDGE0_API_HOST = 'https://judge0.example.com';
    jest.spyOn(global, 'fetch').mockResolvedValue({
      ok: true,
      json: async () => ({ status: { description: 'Accepted' }, stdout: '1', token: 't1', time: '1', memory: '2' }),
    } as Response);
    const repo = makeRepo();
    const languageRepo = makeLanguageRepo();
    repo.save.mockImplementation(async (x) => ({ id: 'r2', ...x }));
    const service = new CodeRunsService(repo as never, languageRepo as never);
    const run = await service.createRun({
      userId: 'u1',
      questionId: 'q1',
      language: 'javascript',
      sourceCode: 'console.log(1)',
    });
    expect(run.provider).toBe('judge0');
  });

  it('creates provider run for typescript', async () => {
    process.env.JUDGE0_API_KEY = 'k';
    process.env.JUDGE0_API_HOST = 'https://judge0.example.com';
    jest.spyOn(global, 'fetch').mockResolvedValue({
      ok: true,
      json: async () => ({ status: { description: 'Accepted' }, stdout: '1' }),
    } as Response);
    const repo = makeRepo();
    const languageRepo = makeLanguageRepo();
    repo.save.mockImplementation(async (x) => x);
    const service = new CodeRunsService(repo as never, languageRepo as never);
    const run = await service.createRun({
      userId: 'u1',
      questionId: 'q1',
      language: 'typescript',
      sourceCode: 'console.log(1)',
    });
    expect(run.status).toBe('Accepted');
  });

  it('uses language_id when provided', async () => {
    process.env.JUDGE0_API_KEY = 'k';
    process.env.JUDGE0_API_HOST = 'https://judge0.example.com';
    const fetchMock = jest.spyOn(global, 'fetch').mockResolvedValue({
      ok: true,
      json: async () => ({ status: { description: 'OK' } }),
    } as Response);
    const repo = makeRepo();
    const languageRepo = makeLanguageRepo();
    repo.save.mockImplementation(async (x) => x);
    const service = new CodeRunsService(repo as never, languageRepo as never);
    await service.createRun({ userId: 'u1', questionId: 'q1', languageId: 42, sourceCode: 'x' });
    expect(fetchMock).toHaveBeenCalled();
    const [, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(JSON.parse(init.body as string).language_id).toBe(42);
  });

  it('maps sparse judge0 payload with defaults', async () => {
    process.env.JUDGE0_API_KEY = 'k';
    process.env.JUDGE0_API_HOST = 'https://judge0.example.com';
    jest.spyOn(global, 'fetch').mockResolvedValue({
      ok: true,
      json: async () => ({ token: 'tok' }),
    } as Response);
    const repo = makeRepo();
    const languageRepo = makeLanguageRepo();
    repo.save.mockImplementation(async (x) => x);
    const service = new CodeRunsService(repo as never, languageRepo as never);
    const run = await service.createRun({
      userId: 'u1',
      questionId: 'q1',
      language: 'python',
      sourceCode: 'print(1)',
    });
    expect(run.status).toBe('completed');
    expect(run.stdout).toBeNull();
    expect(run.stderr).toBeNull();
    expect(run.compileOutput).toBeNull();
    expect(run.timeMs).toBeNull();
    expect(run.memoryKb).toBeNull();
    expect(run.errorMessage).toBeNull();
    expect(run.providerRunId).toBe('tok');
  });

  it('creates provider run for java and cpp and fallback language', async () => {
    process.env.JUDGE0_API_KEY = 'k';
    process.env.JUDGE0_API_HOST = 'https://judge0.example.com';
    jest.spyOn(global, 'fetch').mockResolvedValue({
      ok: true,
      json: async () => ({ status: { description: 'Accepted' } }),
    } as Response);
    const repo = makeRepo();
    const languageRepo = makeLanguageRepo();
    repo.save.mockImplementation(async (x) => x);
    const service = new CodeRunsService(repo as never, languageRepo as never);
    await service.createRun({ userId: 'u1', questionId: 'q1', language: 'java', sourceCode: 'class A{}' });
    await service.createRun({ userId: 'u1', questionId: 'q1', language: 'cpp', sourceCode: 'int main(){}' });
    const run = await service.createRun({ userId: 'u1', questionId: 'q1', language: 'ruby', sourceCode: 'puts 1' });
    expect(run.provider).toBe('judge0');
  });

  it('resolves language id from database mapping table', async () => {
    process.env.JUDGE0_API_KEY = 'k';
    process.env.JUDGE0_API_HOST = 'https://judge0.example.com';
    const fetchMock = jest.spyOn(global, 'fetch').mockResolvedValue({
      ok: true,
      json: async () => ({ status: { description: 'Accepted' } }),
    } as Response);
    const repo = makeRepo();
    const languageRepo = makeLanguageRepo();
    languageRepo.query.mockResolvedValue([{ language_id: 41 }]);
    repo.save.mockImplementation(async (x) => x);
    const service = new CodeRunsService(repo as never, languageRepo as never);

    await service.createRun({ userId: 'u1', questionId: 'q1', language: 'Rust', sourceCode: 'fn main(){}' });
    expect(languageRepo.query).toHaveBeenCalled();
    const [, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(JSON.parse(init.body as string).language_id).toBe(41);
  });
});
