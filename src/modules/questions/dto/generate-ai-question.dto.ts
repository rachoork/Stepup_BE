import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  IsArray,
  IsEnum,
  IsIn,
  IsNumber,
  IsOptional,
  IsString,
  IsUUID,
  Max,
  Min,
} from 'class-validator';

import { QuestionCategory } from '../../../common/enums';

export class GenerateAiQuestionDto {
  @ApiProperty({ enum: QuestionCategory })
  @IsEnum(QuestionCategory)
  category!: QuestionCategory;

  @ApiPropertyOptional({ enum: ['next', 'fresh'], default: 'next' })
  @IsOptional()
  @IsIn(['next', 'fresh'])
  strategy?: 'next' | 'fresh';

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  targetLevel?: string;

  @ApiPropertyOptional({ description: 'Easy | Medium | Hard' })
  @IsOptional()
  @IsString()
  preferDifficulty?: string;

  @ApiPropertyOptional({ type: [String] })
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  excludeQuestionIds?: string[];

  @ApiPropertyOptional({ type: [String] })
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  avoidTitles?: string[];

  @ApiPropertyOptional({ minimum: 0, maximum: 100 })
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  @Max(100)
  recentAverageScore?: number;

  @ApiPropertyOptional()
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  submissionsSampleSize?: number;

  @ApiPropertyOptional()
  @IsOptional()
  @IsUUID()
  userId?: string;

  @ApiPropertyOptional({ description: 'Author / from-prompt flow' })
  @IsOptional()
  @IsString()
  prompt?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  difficulty?: string;
}
