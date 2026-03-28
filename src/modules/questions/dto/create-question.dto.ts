import { IsEnum, IsObject, IsString } from 'class-validator';

import { Difficulty, QuestionCategory } from '../../../common/enums';

export class CreateQuestionDto {
  @IsString()
  id!: string;

  @IsString()
  title!: string;

  @IsEnum(QuestionCategory)
  category!: QuestionCategory;

  @IsEnum(Difficulty)
  difficulty!: Difficulty;

  @IsObject()
  config!: Record<string, unknown>;
}
