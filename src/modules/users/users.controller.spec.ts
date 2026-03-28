import { UsersController } from './users.controller';

const authUser = { id: '11111111-1111-1111-1111-111111111111', email: 't@t.com' };

describe('UsersController', () => {
  const service = {
    create: jest.fn(),
    findAll: jest.fn(),
    findOneOrThrow: jest.fn(),
  };
  const controller = new UsersController(service as never);

  beforeEach(() => jest.clearAllMocks());

  it('creates user via service', async () => {
    service.create.mockResolvedValue({ id: 'u1' });
    await expect(controller.create({ email: 'a@b.com' })).resolves.toEqual({ id: 'u1' });
    expect(service.create).toHaveBeenCalledWith({ email: 'a@b.com' });
  });

  it('lists users via service', async () => {
    service.findAll.mockResolvedValue([{ id: 'u1' }]);
    await expect(controller.findAll()).resolves.toEqual([{ id: 'u1' }]);
  });

  it('gets user via service', async () => {
    service.findOneOrThrow.mockResolvedValue({ id: authUser.id });
    await expect(controller.findOne(authUser, authUser.id)).resolves.toEqual({ id: authUser.id });
    expect(service.findOneOrThrow).toHaveBeenCalledWith(authUser.id);
  });
});
