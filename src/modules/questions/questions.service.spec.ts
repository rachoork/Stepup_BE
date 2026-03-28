import { NotFoundException } from '@nestjs/common';

import { Difficulty, QuestionCategory } from '../../common/enums';
import { QuestionsService } from './questions.service';

describe('QuestionsService', () => {
  const makeRepository = () => ({
    create: jest.fn(),
    save: jest.fn(),
    find: jest.fn(),
    findOne: jest.fn(),
    findAndCount: jest.fn(),
    remove: jest.fn(),
  });

  it('creates when id is new', async () => {
    const repository = makeRepository();
    const payload = {
      id: 'q1',
      title: 'URL Shortener',
      category: QuestionCategory.HLD,
      difficulty: Difficulty.MEDIUM,
      config: {},
    };
    repository.findOne.mockResolvedValue(null);
    repository.create.mockReturnValue(payload);
    repository.save.mockResolvedValue(payload);
    const service = new QuestionsService(repository as never);

    await expect(service.create(payload)).resolves.toEqual(payload);
    expect(repository.create).toHaveBeenCalledWith(payload);
  });

  it('updates when id already exists (upsert)', async () => {
    const repository = makeRepository();
    const existing = {
      id: 'q1',
      title: 'Old',
      category: QuestionCategory.HLD,
      difficulty: Difficulty.EASY,
      config: { a: 1 },
    };
    const incoming = {
      id: 'q1',
      title: 'New title',
      category: QuestionCategory.HLD,
      difficulty: Difficulty.MEDIUM,
      config: { b: 2 },
    };
    repository.findOne.mockResolvedValue(existing);
    repository.save.mockImplementation(async (e) => e);
    const service = new QuestionsService(repository as never);

    await expect(service.create(incoming)).resolves.toMatchObject(incoming);
    expect(repository.create).not.toHaveBeenCalled();
    expect(existing.title).toBe('New title');
  });

  it('returns list', async () => {
    const repository = makeRepository();
    repository.findAndCount.mockResolvedValue([[{ id: 'q1' }], 1]);
    const service = new QuestionsService(repository as never);

    await expect(service.findAll(1, 50)).resolves.toEqual([[{ id: 'q1' }], 1]);
  });

  it('throws when missing', async () => {
    const repository = makeRepository();
    repository.findOne.mockResolvedValue(null);
    const service = new QuestionsService(repository as never);

    await expect(service.findOneOrThrow('q0')).rejects.toBeInstanceOf(NotFoundException);
  });

  it('updates question', async () => {
    const repository = makeRepository();
    repository.findOne.mockResolvedValue({ id: 'q1', title: 'Old' });
    repository.save.mockImplementation(async (x) => x);
    const service = new QuestionsService(repository as never);
    await expect(service.update('q1', { title: 'New' })).resolves.toEqual({ id: 'q1', title: 'New' });
  });

  it('removes question', async () => {
    const repository = makeRepository();
    repository.findOne.mockResolvedValue({ id: 'q1' });
    repository.remove.mockResolvedValue(undefined);
    const service = new QuestionsService(repository as never);
    await expect(service.remove('q1')).resolves.toBeUndefined();
  });
});
