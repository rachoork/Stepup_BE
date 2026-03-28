import { IsArray, IsIn, IsObject, IsOptional, IsString } from 'class-validator';

export class TechQuestionExampleDto {
  @IsOptional()
  @IsString()
  input?: string;

  @IsOptional()
  @IsString()
  output?: string;
}

export class UpsertTechQuestionDto {
  @IsString()
  externalId!: string;

  @IsIn(['SQL', 'NoSQL'])
  pattern!: 'SQL' | 'NoSQL';

  @IsIn(['Easy', 'Medium', 'Hard+'])
  difficulty!: 'Easy' | 'Medium' | 'Hard+';

  @IsString()
  title!: string;

  @IsOptional()
  @IsString()
  problemDescription?: string;

  @IsOptional()
  @IsString()
  schemaOrDataModel?: string;

  @IsOptional()
  @IsString()
  inputOrTask?: string;

  @IsOptional()
  @IsString()
  output?: string;

  @IsOptional()
  @IsString()
  testCheck?: string;

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  constraints?: string[];

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  tags?: string[];

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  hints?: string[];

  @IsOptional()
  @IsArray()
  @IsObject({ each: true })
  sampleExamples?: TechQuestionExampleDto[];

  @IsOptional()
  @IsObject()
  metadata?: Record<string, unknown>;
}

