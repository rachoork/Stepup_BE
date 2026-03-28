import { Body, Controller, Get, Param, Post, UseGuards } from '@nestjs/common';
import { IsInt, IsObject, IsOptional, IsString, IsUUID, Max, Min } from 'class-validator';

import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { AuthUser } from '../../common/types/auth-user.type';
import { resolveUserId } from '../../common/utils/user-scope.util';
import { CodeRunConfigEntity } from './code-run-config.entity';
import { CodeRunConfigService } from './code-run-config.service';

class UpsertCodeRunConfigDto {
  @IsOptional()
  @IsUUID()
  userId?: string;

  @IsOptional()
  @IsString()
  preferredLanguage?: string;

  @IsOptional()
  @IsString()
  editorTheme?: string;

  @IsOptional()
  @IsInt()
  @Min(8)
  @Max(40)
  fontSize?: number;

  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(8)
  tabSize?: number;

  @IsOptional()
  @IsObject()
  additional?: Record<string, unknown>;
}

@Controller('code-run-config')
@UseGuards(JwtAuthGuard)
export class CodeRunConfigController {
  public constructor(private readonly service: CodeRunConfigService) {}

  @Post('upsert')
  public upsert(@CurrentUser() user: AuthUser, @Body() dto: UpsertCodeRunConfigDto): Promise<CodeRunConfigEntity> {
    return this.service.upsert({
      ...dto,
      userId: resolveUserId(user.id, dto.userId),
    });
  }

  @Get('user/:userId')
  public getByUser(@CurrentUser() user: AuthUser, @Param('userId') userId: string): Promise<CodeRunConfigEntity | null> {
    return this.service.getByUser(resolveUserId(user.id, userId));
  }
}
