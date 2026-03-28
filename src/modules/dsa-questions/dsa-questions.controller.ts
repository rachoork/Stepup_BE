import { Controller, Get, ParseIntPipe, Query } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';

import { DsaQuestionEntity } from './dsa-question.entity';
import { DsaQuestionsService } from './dsa-questions.service';

@ApiTags('dsa-questions')
@Controller('dsa-questions')
export class DsaQuestionsController {
  public constructor(private readonly service: DsaQuestionsService) {}

  @Get()
  public list(
    @Query('page', new ParseIntPipe({ optional: true })) page?: number,
    @Query('limit', new ParseIntPipe({ optional: true })) limit?: number,
    @Query('difficulty') difficulty?: string,
    @Query('topic') topic?: string,
    @Query('platform') platform?: string,
    @Query('q') q?: string,
  ): Promise<{
    items: DsaQuestionEntity[];
    data: DsaQuestionEntity[];
    results: DsaQuestionEntity[];
    total: number;
    page: number;
    pageSize: number;
    totalPages: number;
  }> {
    const _page = page ?? 1;
    const _limit = Math.min(100, Math.max(1, limit ?? 100));
    return this.service.list({ page: _page, limit: _limit, difficulty, topic, platform, q }).then(([items, total]) => ({
      items,
      data: items,
      results: items,
      total,
      page: _page,
      pageSize: _limit,
      totalPages: Math.max(1, Math.ceil(total / _limit)),
    }));
  }
}
