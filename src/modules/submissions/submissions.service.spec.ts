import { SubmissionsService } from './submissions.service';

describe('SubmissionsService', () => {
  const makeSubmissionRepo = () => ({
    create: jest.fn(),
    save: jest.fn(),
    find: jest.fn(),
    findOne: jest.fn(),
    findAndCount: jest.fn(),
    remove: jest.fn(),
  });

  const makeCommentRepo = () => ({
    create: jest.fn(),
    save: jest.fn(),
    find: jest.fn(),
  });

  it('creates submission', async () => {
    const repository = makeSubmissionRepo();
    const commentRepository = makeCommentRepo();
    repository.create.mockImplementation((x) => x);
    repository.save.mockImplementation(async (x) => x);
    const service = new SubmissionsService(repository as never, commentRepository as never);

    const result = await service.create({
      userId: 'u1',
      questionId: 'q1',
      answers: {},
      score: 90,
      validationSummary: [],
    });
    expect(result.score).toBe(90);
  });

  it('lists user submissions', async () => {
    const repository = makeSubmissionRepo();
    const commentRepository = makeCommentRepo();
    repository.findAndCount.mockResolvedValue([[{ id: 's1' }], 1]);
    const service = new SubmissionsService(repository as never, commentRepository as never);
    await expect(service.listByUser('u1', 1, 50)).resolves.toEqual([[{ id: 's1' }], 1]);
  });

  it('removes submission', async () => {
    const repository = makeSubmissionRepo();
    const commentRepository = makeCommentRepo();
    repository.findOne.mockResolvedValue({ id: 's1', userId: 'u1' });
    repository.remove.mockResolvedValue(undefined);
    const service = new SubmissionsService(repository as never, commentRepository as never);
    await expect(service.remove('s1', 'u1')).resolves.toBeUndefined();
  });

  it('throws when submission missing', async () => {
    const repository = makeSubmissionRepo();
    const commentRepository = makeCommentRepo();
    repository.findOne.mockResolvedValue(null);
    const service = new SubmissionsService(repository as never, commentRepository as never);
    await expect(service.remove('missing', 'u1')).rejects.toBeTruthy();
  });

  it('adds comment when submission exists', async () => {
    const repository = makeSubmissionRepo();
    const commentRepository = makeCommentRepo();
    repository.findOne.mockResolvedValue({ id: 's1' });
    commentRepository.create.mockImplementation((x) => x);
    commentRepository.save.mockResolvedValue({ id: 'c1' });
    const service = new SubmissionsService(repository as never, commentRepository as never);
    await expect(
      service.addComment({
        submissionId: 's1',
        userId: 'u1',
        authorUserId: 'u1',
        authorType: 'USER',
        comment: 'nice',
      }),
    ).resolves.toMatchObject({ id: 'c1' });
  });

  it('lists comments by submission', async () => {
    const repository = makeSubmissionRepo();
    const commentRepository = makeCommentRepo();
    repository.findOne.mockResolvedValue({ id: 's1' });
    commentRepository.find.mockResolvedValue([{ id: 'c1' }]);
    const service = new SubmissionsService(repository as never, commentRepository as never);
    await expect(service.listCommentsBySubmission('s1', 'u1')).resolves.toHaveLength(1);
  });

  it('lists comments by user', async () => {
    const repository = makeSubmissionRepo();
    const commentRepository = makeCommentRepo();
    commentRepository.find.mockResolvedValue([]);
    const service = new SubmissionsService(repository as never, commentRepository as never);
    await expect(service.listCommentsByUser('u1')).resolves.toEqual([]);
  });
});
