import { Body, Controller, Get, Post, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { IsEmail } from 'class-validator';

import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { AuthUser } from '../../common/types/auth-user.type';
import { AuthResponse, AuthService } from './auth.service';

class LoginDto {
  @IsEmail()
  email!: string;
}

@ApiTags('auth')
@Controller()
export class AuthController {
  public constructor(private readonly authService: AuthService) {}

  @Post('auth/login')
  public login(@Body() dto: LoginDto): Promise<AuthResponse> {
    return this.authService.loginOrRegister(dto.email);
  }

  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth('bearer')
  @Get('me')
  public me(@CurrentUser() user: AuthUser): AuthUser {
    return user;
  }
}
