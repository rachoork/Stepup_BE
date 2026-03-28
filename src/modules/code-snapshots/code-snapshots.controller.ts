import { Body, Controller, Get, Param, Post, UseGuards } from '@nestjs/common';
import { IsObject, IsOptional, IsString, IsUUID } from 'class-validator';

import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { AuthUser } from '../../common/types/auth-user.type';
import { resolveUserId } from '../../common/utils/user-scope.util';
import { CodeSnapshotEntity } from './code-snapshot.entity';
import { CodeSnapshotsService } from './code-snapshots.service';

class UpsertCodeSnapshotDto {
  @IsOptional()
  @IsUUID()
  userId?: string;

  @IsString()
  questionId!: string;

  @IsString()
  language!: string;

  @IsString()
  code!: string;

  @IsOptional()
  @IsObject()
  metadata?: Record<string, unknown>;
}

@Controller('code-snapshots')
@UseGuards(JwtAuthGuard)
export class CodeSnapshotsController {
  public constructor(private readonly service: CodeSnapshotsService) {}

  @Post('upsert')
  public upsert(@CurrentUser() user: AuthUser, @Body() dto: UpsertCodeSnapshotDto): Promise<CodeSnapshotEntity> {
    return this.service.upsert({
      ...dto,
      userId: resolveUserId(user.id, dto.userId),
    });
  }

  @Get('user/:userId')
  public listByUser(@CurrentUser() user: AuthUser, @Param('userId') userId: string): Promise<CodeSnapshotEntity[]> {
    return this.service.listByUser(resolveUserId(user.id, userId));
  }
}
