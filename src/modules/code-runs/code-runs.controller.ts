import { BadRequestException, Body, Controller, Get, Param, Post, UseGuards } from '@nestjs/common';
import { IsInt, IsOptional, IsString, IsUUID, MaxLength } from 'class-validator';
import { Throttle } from '@nestjs/throttler';

import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { AuthUser } from '../../common/types/auth-user.type';
import { resolveUserId } from '../../common/utils/user-scope.util';
import { CodeRunEntity } from './code-run.entity';
import { CodeRunsService } from './code-runs.service';

class CreateCodeRunDto {
  @IsOptional()
  @IsUUID()
  userId?: string;

  @IsString()
  questionId?: string;

  @IsOptional()
  @IsString()
  language?: string;

  @IsString()
  @MaxLength(100_000)
  sourceCode?: string;

  @IsOptional()
  @IsInt()
  language_id?: number;

  @IsOptional()
  @IsString()
  source_code?: string;

  @IsOptional()
  @IsString()
  stdin?: string;
}

@Controller('code-runs')
@UseGuards(JwtAuthGuard)
export class CodeRunsController {
  public constructor(private readonly service: CodeRunsService) {}

  @Post()
  @Throttle({ default: { limit: 30, ttl: 60_000 } })
  public async createRun(
    @CurrentUser() user: AuthUser,
    @Body() dto: CreateCodeRunDto,
  ): Promise<{
    runId: string;
    stdout: string | null;
    stderr: string | null;
    compile_output: string | null;
    message: string | null;
    status: string;
    time: number | null;
    memory: number | null;
  }> {
    const sourceCode = dto.sourceCode ?? dto.source_code;
    if (!sourceCode) {
      throw new BadRequestException('source_code is required');
    }

    const run = await this.service.createRun({
      ...dto,
      sourceCode,
      languageId: dto.language_id,
      userId: resolveUserId(user.id, dto.userId),
    });
    return {
      runId: run.id,
      stdout: run.stdout,
      stderr: run.stderr,
      compile_output: run.compileOutput,
      message: run.errorMessage,
      status: run.status,
      time: run.timeMs,
      memory: run.memoryKb,
    };
  }

  @Get(':runId')
  public getRun(@CurrentUser() user: AuthUser, @Param('runId') runId: string): Promise<CodeRunEntity> {
    return this.service.getRunById(runId, user.id);
  }
}
