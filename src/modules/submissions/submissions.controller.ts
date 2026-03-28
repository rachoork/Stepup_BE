import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseIntPipe,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { IsArray, IsIn, IsInt, IsObject, IsOptional, IsString, IsUUID, Max, Min } from 'class-validator';

import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { AuthUser } from '../../common/types/auth-user.type';
import { resolveUserId } from '../../common/utils/user-scope.util';
import { SubmissionCommentEntity } from './submission-comment.entity';
import { SubmissionEntity } from './submission.entity';
import { SubmissionsService } from './submissions.service';

class CreateSubmissionDto {
  @IsOptional()
  @IsUUID()
  userId?: string;

  @IsString()
  questionId!: string;

  @IsObject()
  answers!: Record<string, unknown>;

  @IsArray()
  validationSummary!: Array<Record<string, unknown>>;

  @IsInt()
  @Min(0)
  @Max(100)
  score!: number;
}

class CreateSubmissionCommentDto {
  @IsOptional()
  @IsUUID()
  userId?: string;

  @IsOptional()
  @IsIn(['USER', 'REVIEWER', 'AI', 'SYSTEM'])
  authorType?: 'USER' | 'REVIEWER' | 'AI' | 'SYSTEM';

  @IsString()
  comment!: string;

  @IsOptional()
  @IsObject()
  metadata?: Record<string, unknown>;
}

@ApiTags('submissions')
@ApiBearerAuth('bearer')
@Controller('submissions')
@UseGuards(JwtAuthGuard)
export class SubmissionsController {
  public constructor(private readonly service: SubmissionsService) {}

  @Post()
  public create(@CurrentUser() user: AuthUser, @Body() dto: CreateSubmissionDto): Promise<SubmissionEntity> {
    return this.service.create({ ...dto, userId: resolveUserId(user.id, dto.userId) });
  }

  @Get('user/:userId')
  public listByUser(
    @CurrentUser() user: AuthUser,
    @Param('userId') userId: string,
    @Query('page', new ParseIntPipe({ optional: true })) page?: number,
    @Query('limit', new ParseIntPipe({ optional: true })) limit?: number,
  ): Promise<{
    items: SubmissionEntity[];
    data: SubmissionEntity[];
    total: number;
    page: number;
    pageSize: number;
    totalPages: number;
  }> {
    const _page = page ?? 1;
    const _limit = Math.min(100, Math.max(1, limit ?? 50));
    return this.service.listByUser(resolveUserId(user.id, userId), _page, _limit).then(([items, total]) => ({
      items,
      data: items,
      total,
      page: _page,
      pageSize: _limit,
      totalPages: Math.max(1, Math.ceil(total / _limit)),
    }));
  }

  @Delete(':id')
  public async remove(@CurrentUser() user: AuthUser, @Param('id') id: string): Promise<{ deleted: boolean }> {
    await this.service.remove(id, user.id);
    return { deleted: true };
  }

  @Post(':submissionId/comments')
  public addComment(
    @CurrentUser() user: AuthUser,
    @Param('submissionId') submissionId: string,
    @Body() dto: CreateSubmissionCommentDto,
  ): Promise<SubmissionCommentEntity> {
    const scopedUserId = resolveUserId(user.id, dto.userId);
    return this.service.addComment({
      submissionId,
      userId: scopedUserId,
      authorUserId: user.id,
      authorType: dto.authorType ?? 'USER',
      comment: dto.comment,
      metadata: dto.metadata ?? {},
    });
  }

  @Get(':submissionId/comments')
  public listCommentsBySubmission(
    @CurrentUser() user: AuthUser,
    @Param('submissionId') submissionId: string,
    @Query('userId') userId?: string,
  ): Promise<SubmissionCommentEntity[]> {
    return this.service.listCommentsBySubmission(submissionId, resolveUserId(user.id, userId));
  }

  @Get('user/:userId/comments')
  public listCommentsByUser(
    @CurrentUser() user: AuthUser,
    @Param('userId') userId: string,
  ): Promise<SubmissionCommentEntity[]> {
    return this.service.listCommentsByUser(resolveUserId(user.id, userId));
  }
}
