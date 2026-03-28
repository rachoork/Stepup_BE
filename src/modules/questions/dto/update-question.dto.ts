import { IsEnum, IsObject, IsOptional, IsString } from 'class-validator';

import { Difficulty, QuestionCategory } from '../../../common/enums';

export class UpdateQuestionDto {
  @IsOptional()
  @IsString()
  title?: string;

  @IsOptional()
  @IsEnum(QuestionCategory)
  category?: QuestionCategory;

  @IsOptional()
  @IsEnum(Difficulty)
  difficulty?: Difficulty;

  @IsOptional()
  @IsObject()
  config?: Record<string, unknown>;
}
