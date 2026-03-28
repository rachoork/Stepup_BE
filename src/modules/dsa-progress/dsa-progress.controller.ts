import { Body, Controller, Get, Param, Post, UseGuards } from '@nestjs/common';
import { IsBoolean, IsEnum, IsOptional, IsString, IsUUID } from 'class-validator';

import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { AuthUser } from '../../common/types/auth-user.type';
import { resolveUserId } from '../../common/utils/user-scope.util';
import { DsaStatus } from '../../common/enums';
import { DsaProgressEntity } from './dsa-progress.entity';
import { DsaProgressService } from './dsa-progress.service';

class UpsertDsaProgressDto {
  @IsOptional()
  @IsUUID()
  userId?: string;

  @IsString()
  questionId!: string;

  @IsOptional()
  @IsBoolean()
  completed?: boolean;

  @IsOptional()
  @IsEnum(DsaStatus)
  status?: DsaStatus;

  @IsOptional()
  @IsString()
  notes?: string;
}

@Controller('dsa-progress')
@UseGuards(JwtAuthGuard)
export class DsaProgressController {
  public constructor(private readonly service: DsaProgressService) {}

  @Post('upsert')
  public upsert(@CurrentUser() user: AuthUser, @Body() dto: UpsertDsaProgressDto): Promise<DsaProgressEntity> {
    return this.service.upsert({
      ...dto,
      userId: resolveUserId(user.id, dto.userId),
      notes: dto.notes ?? '',
    });
  }

  @Get('user/:userId')
  public listByUser(@CurrentUser() user: AuthUser, @Param('userId') userId: string): Promise<DsaProgressEntity[]> {
    return this.service.listByUser(resolveUserId(user.id, userId));
  }
}
