import { Body, Controller, Get, Param, Post, UseGuards } from '@nestjs/common';
import { IsEnum, IsObject, IsOptional, IsString, IsUUID } from 'class-validator';

import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { AuthUser } from '../../common/types/auth-user.type';
import { resolveUserId } from '../../common/utils/user-scope.util';
import { QuestionCategory } from '../../common/enums';
import { WorkspaceAnswerEntity } from './workspace-answer.entity';
import { WorkspaceAnswersService } from './workspace-answers.service';

class UpsertWorkspaceAnswerDto {
  @IsOptional()
  @IsUUID()
  userId?: string;

  @IsString()
  questionId!: string;

  @IsEnum(QuestionCategory)
  category!: QuestionCategory;

  @IsObject()
  answers!: Record<string, unknown>;
}

@Controller('workspace-answers')
@UseGuards(JwtAuthGuard)
export class WorkspaceAnswersController {
  public constructor(private readonly service: WorkspaceAnswersService) {}

  @Post('upsert')
  public upsert(
    @CurrentUser() user: AuthUser,
    @Body() dto: UpsertWorkspaceAnswerDto,
  ): Promise<WorkspaceAnswerEntity> {
    return this.service.upsert({ ...dto, userId: resolveUserId(user.id, dto.userId) });
  }

  @Get('user/:userId')
  public listByUser(
    @CurrentUser() user: AuthUser,
    @Param('userId') userId: string,
  ): Promise<WorkspaceAnswerEntity[]> {
    return this.service.listByUser(resolveUserId(user.id, userId));
  }

  @Get('user/:userId/question/:questionId')
  public getByQuestion(
    @CurrentUser() user: AuthUser,
    @Param('userId') userId: string,
    @Param('questionId') questionId: string,
  ): Promise<WorkspaceAnswerEntity | null> {
    return this.service.getByQuestion(resolveUserId(user.id, userId), questionId);
  }
}
