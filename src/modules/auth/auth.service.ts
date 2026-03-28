import { Injectable } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';

import { UserEntity } from '../users/user.entity';
import { UsersService } from '../users/users.service';

export interface AuthResponse {
  accessToken: string;
  user: Pick<UserEntity, 'id' | 'email' | 'createdAt'>;
}

@Injectable()
export class AuthService {
  public constructor(
    private readonly usersService: UsersService,
    private readonly jwtService: JwtService,
  ) {}

  public async loginOrRegister(email: string): Promise<AuthResponse> {
    const user = await this.usersService.findOrCreateByEmail(email);
    const accessToken = await this.jwtService.signAsync({
      sub: user.id,
      email: user.email,
    });

    return {
      accessToken,
      user: { id: user.id, email: user.email, createdAt: user.createdAt },
    };
  }
}
