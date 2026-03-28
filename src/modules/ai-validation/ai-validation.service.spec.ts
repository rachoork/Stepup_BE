import { AiValidationService } from './ai-validation.service';

describe('AiValidationService', () => {
  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('returns mock validation when api key missing', async () => {
    const service = new AiValidationService();
    const result = await service.validate({
      questionContext: 'ctx',
      rubric: 'rubric',
      answer: {},
    });

    expect(result.provider).toBe('mock');
    expect(result.feedback.length).toBeGreaterThan(0);
  });

  it('returns failure feedback when http status is not ok', async () => {
    jest.spyOn(global, 'fetch').mockResolvedValue({
      ok: false,
      status: 429,
    } as Response);

    const service = new AiValidationService();
    const result = await service.validate({
      apiKey: 'key',
      model: 'm',
      questionContext: 'ctx',
      rubric: 'rubric',
      answer: {},
    });

    expect(result.provider).toBe('openrouter');
    expect(result.feedback[0]).toContain('429');
  });

  it('parses model response JSON when valid', async () => {
    jest.spyOn(global, 'fetch').mockResolvedValue({
      ok: true,
      json: async () => ({
        choices: [{ message: { content: JSON.stringify({ status: 'ok', feedback: ['good'] }) } }],
      }),
    } as Response);

    const service = new AiValidationService();
    const result = await service.validate({
      apiKey: 'key',
      questionContext: 'ctx',
      rubric: 'rubric',
      answer: {},
    });

    expect(result.status).toBe('ok');
    expect(result.feedback).toEqual(['good']);
  });

  it('handles invalid json from model', async () => {
    jest.spyOn(global, 'fetch').mockResolvedValue({
      ok: true,
      json: async () => ({
        choices: [{ message: { content: 'not-json' } }],
      }),
    } as Response);

    const service = new AiValidationService();
    const result = await service.validate({
      apiKey: 'key',
      questionContext: 'ctx',
      rubric: 'rubric',
      answer: {},
    });

    expect(result.feedback[0]).toContain('not valid JSON');
  });

  it('falls back when model json omits expected fields', async () => {
    jest.spyOn(global, 'fetch').mockResolvedValue({
      ok: true,
      json: async () => ({
        choices: [{ message: { content: '{}' } }],
      }),
    } as Response);

    const service = new AiValidationService();
    const result = await service.validate({
      apiKey: 'key',
      questionContext: 'ctx',
      rubric: 'rubric',
      answer: {},
    });

    expect(result.status).toBe('needs_improvement');
    expect(result.feedback[0]).toContain('could not be validated');
  });

  it('falls back when model content is missing', async () => {
    jest.spyOn(global, 'fetch').mockResolvedValue({
      ok: true,
      json: async () => ({
        choices: [{ message: {} }],
      }),
    } as Response);

    const service = new AiValidationService();
    const result = await service.validate({
      apiKey: 'key',
      questionContext: 'ctx',
      rubric: 'rubric',
      answer: {},
    });

    expect(result.status).toBe('needs_improvement');
  });
});
