import { AuthService } from './auth.service';

describe('AuthService', () => {
  it('logs in and returns token', async () => {
    const usersService = {
      findOrCreateByEmail: jest.fn().mockResolvedValue({
        id: 'u1',
        email: 'x@y.com',
        createdAt: new Date('2026-01-01'),
      }),
    };
    const jwtService = {
      signAsync: jest.fn().mockResolvedValue('token'),
    };
    const service = new AuthService(usersService as never, jwtService as never);
    const result = await service.loginOrRegister('x@y.com');
    expect(result.accessToken).toBe('token');
    expect(result.user.id).toBe('u1');
  });
});
