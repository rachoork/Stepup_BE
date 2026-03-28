jest.mock('pg', () => {
  const query = jest.fn().mockImplementation(async (sql: string) => {
    if (sql === 'BEGIN' || sql === 'COMMIT' || sql === 'ROLLBACK') {
      return {};
    }
    return { rows: [] };
  });
  return {
    Client: jest.fn().mockImplementation(() => ({
      connect: jest.fn().mockResolvedValue(undefined),
      query,
      end: jest.fn().mockResolvedValue(undefined),
    })),
  };
});

jest.mock('../../database/seeds/tdd-corpus-import', () => ({
  importTddCorpus: jest.fn().mockResolvedValue({ imported: 7 }),
  parseTddCorpus: jest.fn().mockReturnValue({ questionCount: 5, hasBundle: true }),
}));

import { importTddCorpus, parseTddCorpus } from '../../database/seeds/tdd-corpus-import';
import { QuestionBankImportService } from './question-bank-import.service';

describe('QuestionBankImportService', () => {
  let service: QuestionBankImportService;

  beforeEach(() => {
    service = new QuestionBankImportService();
    jest.clearAllMocks();
  });

  it('parseTechQuestionsJson returns question count', () => {
    expect(service.parseTechQuestionsJson('{"questions":[{},{},{}]}')).toEqual({ count: 3 });
  });

  it('parseTddQuestionsJson maps parseTddCorpus', () => {
    expect(service.parseTddQuestionsJson('{}')).toEqual({ count: 5, hasBundle: true });
    expect(parseTddCorpus).toHaveBeenCalled();
  });

  it('importTddQuestionsJsonUpsert delegates to importTddCorpus', async () => {
    await expect(service.importTddQuestionsJsonUpsert('{}')).resolves.toEqual({ imported: 7 });
    expect(importTddCorpus).toHaveBeenCalled();
  });

  it('importTddQuestionsJsonReplace delegates to importTddCorpus', async () => {
    await expect(service.importTddQuestionsJsonReplace('{}')).resolves.toEqual({ imported: 7 });
    expect(importTddCorpus).toHaveBeenCalled();
  });
});
