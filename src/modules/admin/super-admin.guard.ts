import { CanActivate, ExecutionContext, ForbiddenException, Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';

import { AuthUser } from '../../common/types/auth-user.type';
import { UserRoleEntity } from './user-role.entity';

@Injectable()
export class SuperAdminGuard implements CanActivate {
  public constructor(
    @InjectRepository(UserRoleEntity)
    private readonly userRoleRepository: Repository<UserRoleEntity>,
  ) {}

  public async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest<{ user?: AuthUser }>();
    const user = request.user;
    if (!user) {
      throw new ForbiddenException('Admin access requires authenticated user');
    }

    const emailAllowList = (process.env.SUPER_ADMIN_EMAILS ?? '')
      .split(',')
      .map((entry) => entry.trim().toLowerCase())
      .filter(Boolean);
    if (emailAllowList.includes(user.email.toLowerCase())) {
      return true;
    }

    const role = await this.userRoleRepository.findOne({
      where: {
        userId: user.id,
        role: 'super_admin',
      },
    });
    if (role) {
      return true;
    }

    throw new ForbiddenException('Only super-admin users can access this resource');
  }
}
