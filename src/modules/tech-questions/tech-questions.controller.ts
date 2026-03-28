import { Controller, Get, Query } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsIn, IsInt, IsOptional, IsString, Max, Min } from 'class-validator';

import { TechQuestionsService } from './tech-questions.service';

class ListTechQuestionsQueryDto {
  @IsOptional()
  @IsIn(['SQL', 'NoSQL'])
  pattern?: 'SQL' | 'NoSQL';

  @IsOptional()
  @IsIn(['Easy', 'Medium', 'Hard+'])
  difficulty?: 'Easy' | 'Medium' | 'Hard+';

  @IsOptional()
  @IsString()
  q?: string;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  page?: number;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(100)
  pageSize?: number;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(100)
  limit?: number;
}

@ApiTags('tech-questions')
@Controller('tech-questions')
export class TechQuestionsController {
  public constructor(private readonly techQuestionsService: TechQuestionsService) {}

  @Get()
  @ApiOperation({ summary: 'List SQL / NoSQL tech interview questions' })
  public async list(@Query() query: ListTechQuestionsQueryDto) {
    const result = await this.techQuestionsService.list({
      ...query,
      pageSize: query.pageSize ?? query.limit,
    });
    return {
      ...result,
      data: result.items,
      results: result.items,
    };
  }
}

