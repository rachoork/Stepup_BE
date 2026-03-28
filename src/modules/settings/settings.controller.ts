import { Body, Controller, Get, Param, Post, UseGuards } from '@nestjs/common';
import { IsBoolean, IsOptional, IsString, IsUUID } from 'class-validator';

import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { AuthUser } from '../../common/types/auth-user.type';
import { resolveUserId } from '../../common/utils/user-scope.util';
import { SettingsService } from './settings.service';
import { UserSettingsEntity } from './user-settings.entity';

class UpsertSettingsDto {
  @IsOptional()
  @IsUUID()
  userId?: string;

  @IsOptional()
  @IsString()
  theme?: string;

  @IsOptional()
  @IsString()
  apiKey?: string;

  @IsOptional()
  @IsString()
  model?: string;

  @IsOptional()
  @IsString()
  targetLevel?: string;

  @IsOptional()
  @IsString()
  customModel?: string;

  @IsOptional()
  @IsBoolean()
  useCustomModel?: boolean;

  @IsOptional()
  @IsString()
  aiProvider?: string;
}

@Controller('settings')
@UseGuards(JwtAuthGuard)
export class SettingsController {
  public constructor(private readonly service: SettingsService) {}

  @Post('upsert')
  public upsert(@CurrentUser() user: AuthUser, @Body() dto: UpsertSettingsDto): Promise<UserSettingsEntity> {
    return this.service.upsert({
      userId: resolveUserId(user.id, dto.userId),
      theme: dto.theme,
      apiKey: dto.apiKey ?? null,
      model: dto.model,
      targetLevel: dto.targetLevel,
      customModel: dto.customModel ?? null,
      useCustomModel: dto.useCustomModel,
      aiProvider: dto.aiProvider,
    });
  }

  @Get('user/:userId')
  public getByUser(@CurrentUser() user: AuthUser, @Param('userId') userId: string): Promise<UserSettingsEntity | null> {
    return this.service.getByUser(resolveUserId(user.id, userId));
  }
}
