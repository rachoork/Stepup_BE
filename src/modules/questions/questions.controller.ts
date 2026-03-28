import { Body, Controller, Delete, Get, Param, ParseIntPipe, Post, Put, Query, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';

import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { AuthUser } from '../../common/types/auth-user.type';
import { resolveUserId } from '../../common/utils/user-scope.util';
import { CreateQuestionDto } from './dto/create-question.dto';
import { GenerateAiQuestionDto } from './dto/generate-ai-question.dto';
import { UpdateQuestionDto } from './dto/update-question.dto';
import { QuestionEntity } from './question.entity';
import { GenerateAiQuestionResponse, QuestionsAiService } from './questions-ai.service';
import { QuestionsService } from './questions.service';

@ApiTags('questions')
@Controller('questions')
export class QuestionsController {
  public constructor(
    private readonly questionsService: QuestionsService,
    private readonly questionsAiService: QuestionsAiService,
  ) {}

  /** Registered on the main questions controller so POST /api/v1/questions/ai/* always resolves (avoids nested-controller 404s). */
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth('bearer')
  @Post('ai/generate')
  @ApiOperation({ summary: 'Generate or fetch next AI question (server-side LLM, canonical)' })
  public generateAiQuestion(@CurrentUser() user: AuthUser, @Body() dto: GenerateAiQuestionDto): Promise<GenerateAiQuestionResponse> {
    return this.questionsAiService.generate({
      ...dto,
      userId: resolveUserId(user.id, dto.userId),
    });
  }

  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth('bearer')
  @Post('ai/next')
  @ApiOperation({ summary: 'Legacy alias for POST /questions/ai/generate' })
  public generateAiQuestionNext(
    @CurrentUser() user: AuthUser,
    @Body() dto: GenerateAiQuestionDto,
  ): Promise<GenerateAiQuestionResponse> {
    return this.questionsAiService.generate({
      ...dto,
      userId: resolveUserId(user.id, dto.userId),
    });
  }

  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth('bearer')
  @Post()
  public create(@Body() dto: CreateQuestionDto): Promise<QuestionEntity> {
    return this.questionsService.create(dto);
  }

  @Get()
  public findAll(
    @Query('page', new ParseIntPipe({ optional: true })) page?: number,
    @Query('limit', new ParseIntPipe({ optional: true })) limit?: number,
  ): Promise<{
    items: QuestionEntity[];
    data: QuestionEntity[];
    results: QuestionEntity[];
    total: number;
    page: number;
    pageSize: number;
    totalPages: number;
  }> {
    const _page = page ?? 1;
    const _limit = limit ?? 50;
    return this.questionsService.findAll(_page, _limit).then(([items, total]) => ({
      items,
      data: items,
      results: items,
      total,
      page: _page,
      pageSize: Math.min(100, Math.max(1, _limit)),
      totalPages: Math.max(1, Math.ceil(total / Math.min(100, Math.max(1, _limit)))),
    }));
  }

  @Get(':id')
  public findOne(@Param('id') id: string): Promise<QuestionEntity> {
    return this.questionsService.findOneOrThrow(id);
  }

  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth('bearer')
  @Put(':id')
  public update(@Param('id') id: string, @Body() dto: UpdateQuestionDto): Promise<QuestionEntity> {
    return this.questionsService.update(id, dto);
  }

  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth('bearer')
  @Delete(':id')
  public async remove(@Param('id') id: string): Promise<{ deleted: boolean }> {
    await this.questionsService.remove(id);
    return { deleted: true };
  }
}
