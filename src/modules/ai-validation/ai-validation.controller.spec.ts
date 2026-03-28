import { AiValidationController } from './ai-validation.controller';

describe('AiValidationController', () => {
  const service = {
    validate: jest.fn(),
  };
  const controller = new AiValidationController(service as never);

  beforeEach(() => jest.clearAllMocks());

  it('delegates validation to service', async () => {
    const dto = {
      apiKey: 'k',
      model: 'm',
      questionContext: 'context',
      rubric: 'rubric',
      answer: { a: 1 },
    };
    const result = { status: 'ok', feedback: ['good'], model: 'm', provider: 'openrouter' } as const;
    service.validate.mockResolvedValue(result);

    await expect(controller.validate(dto)).resolves.toEqual(result);
    expect(service.validate).toHaveBeenCalledWith(dto);
  });
});
