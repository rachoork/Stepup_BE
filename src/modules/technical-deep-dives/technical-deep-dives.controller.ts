import { Controller, Get, Param, ParseUUIDPipe, Query, NotFoundException } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsInt, IsOptional, IsString, Max, Min } from 'class-validator';

import { TechnicalDeepDivesService, type TddFilterFacets } from './technical-deep-dives.service';

class ListTddQueryDto {
  @IsOptional()
  @IsString()
  pattern?: string;

  @IsOptional()
  @IsString()
  difficulty?: string;

  @IsOptional()
  @IsString()
  role?: string;

  @IsOptional()
  @IsString()
  questionType?: string;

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

@ApiTags('technical-deep-dives')
@Controller('technical-deep-dives')
export class TechnicalDeepDivesController {
  public constructor(private readonly service: TechnicalDeepDivesService) {}

  /** Shared body for facet dropdowns (UI: `/filters` or `/meta/filters`). */
  private async filtersPayload(): Promise<TddFilterFacets & { data: TddFilterFacets }> {
    const facets = await this.service.getFilterFacets();
    return { ...facets, data: facets };
  }

  @Get('bundle')
  @ApiOperation({ summary: 'Platform / architecture bundle JSON (optional slug)' })
  public async getBundle(@Query('slug') slug?: string) {
    const resolved = slug?.trim() || 'faang-platform-v1';
    const row = await this.service.getBundle(resolved);
    if (!row) {
      throw new NotFoundException(`Technical deep dives bundle ${resolved} not found`);
    }
    return { slug: resolved, bundle: row };
  }

  @Get()
  @ApiOperation({ summary: 'List Tech DeepDive questions (paginated, filterable)' })
  public async list(@Query() query: ListTddQueryDto) {
    const result = await this.service.list({
      ...query,
      pageSize: query.pageSize ?? query.limit,
    });
    return {
      ...result,
      data: result.items,
      results: result.items,
      questions: result.items,
    };
  }

  @Get('filters')
  @ApiOperation({ summary: 'Facet values for pattern, difficulty, role, questionType' })
  public filters() {
    return this.filtersPayload();
  }

  /** Alias for clients that probe `/meta/filters` first. */
  @Get('meta/filters')
  @ApiOperation({ summary: 'Same as GET /filters (alias)' })
  public metaFilters() {
    return this.filtersPayload();
  }

  @Get('external/:externalId')
  @ApiOperation({ summary: 'Question detail by stable external id (e.g. SD-001)' })
  public findByExternal(@Param('externalId') externalId: string) {
    return this.service.findByExternalId(externalId);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Question detail by UUID' })
  public findOne(@Param('id', new ParseUUIDPipe({ version: '4' })) id: string) {
    return this.service.findById(id);
  }
}
