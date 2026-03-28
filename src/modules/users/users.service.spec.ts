import { NotFoundException } from '@nestjs/common';

import { UsersService } from './users.service';

describe('UsersService', () => {
  const makeRepository = () => ({
    create: jest.fn(),
    save: jest.fn(),
    find: jest.fn(),
    findOne: jest.fn(),
  });

  it('creates a user', async () => {
    const repository = makeRepository();
    repository.create.mockReturnValue({ email: 'a@b.com' });
    repository.save.mockResolvedValue({ id: 'u1', email: 'a@b.com' });
    const service = new UsersService(repository as never);

    const user = await service.create({ email: 'a@b.com' });
    expect(user.id).toBe('u1');
  });

  it('throws when user not found', async () => {
    const repository = makeRepository();
    repository.findOne.mockResolvedValue(null);
    const service = new UsersService(repository as never);

    await expect(service.findOneOrThrow('x')).rejects.toBeInstanceOf(NotFoundException);
  });

  it('returns users list', async () => {
    const repository = makeRepository();
    repository.find.mockResolvedValue([{ id: 'u1' }]);
    const service = new UsersService(repository as never);

    await expect(service.findAll()).resolves.toHaveLength(1);
  });

  it('finds by email', async () => {
    const repository = makeRepository();
    repository.findOne.mockResolvedValue({ id: 'u1', email: 'a@b.com' });
    const service = new UsersService(repository as never);
    await expect(service.findByEmail('a@b.com')).resolves.toEqual({ id: 'u1', email: 'a@b.com' });
  });

  it('returns existing user in findOrCreateByEmail', async () => {
    const repository = makeRepository();
    repository.findOne.mockResolvedValue({ id: 'u1', email: 'a@b.com' });
    const service = new UsersService(repository as never);
    await expect(service.findOrCreateByEmail('a@b.com')).resolves.toEqual({ id: 'u1', email: 'a@b.com' });
  });

  it('creates user in findOrCreateByEmail when absent', async () => {
    const repository = makeRepository();
    repository.findOne.mockResolvedValueOnce(null);
    repository.create.mockReturnValue({ email: 'new@x.com' });
    repository.save.mockResolvedValue({ id: 'u2', email: 'new@x.com' });
    const service = new UsersService(repository as never);
    await expect(service.findOrCreateByEmail('new@x.com')).resolves.toEqual({
      id: 'u2',
      email: 'new@x.com',
    });
  });

  it('returns user when found by id', async () => {
    const repository = makeRepository();
    repository.findOne.mockResolvedValue({ id: 'u1' });
    const service = new UsersService(repository as never);
    await expect(service.findOneOrThrow('u1')).resolves.toEqual({ id: 'u1' });
  });
});
