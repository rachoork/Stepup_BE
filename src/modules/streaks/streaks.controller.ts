import { Body, Controller, Get, Param, Post, UseGuards } from '@nestjs/common';
import { IsDateString, IsInt, IsOptional, IsUUID, Min } from 'class-validator';

import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { AuthUser } from '../../common/types/auth-user.type';
import { resolveUserId } from '../../common/utils/user-scope.util';
import { StreaksService } from './streaks.service';
import { UserStreakEntity } from './user-streak.entity';

class UpsertStreakDto {
  @IsOptional()
  @IsUUID()
  userId?: string;

  @IsInt()
  @Min(0)
  currentStreak!: number;

  @IsInt()
  @Min(0)
  longestStreak!: number;

  @IsInt()
  @Min(0)
  totalSessions!: number;

  @IsOptional()
  @IsDateString()
  lastPracticeDate?: string;
}

@Controller('streaks')
@UseGuards(JwtAuthGuard)
export class StreaksController {
  public constructor(private readonly service: StreaksService) {}

  @Post('upsert')
  public upsert(@CurrentUser() user: AuthUser, @Body() dto: UpsertStreakDto): Promise<UserStreakEntity> {
    return this.service.upsert({
      userId: resolveUserId(user.id, dto.userId),
      currentStreak: dto.currentStreak,
      longestStreak: dto.longestStreak,
      totalSessions: dto.totalSessions,
      lastPracticeDate: dto.lastPracticeDate ?? null,
    });
  }

  @Get('user/:userId')
  public getByUser(@CurrentUser() user: AuthUser, @Param('userId') userId: string): Promise<UserStreakEntity | null> {
    return this.service.getByUser(resolveUserId(user.id, userId));
  }
}
