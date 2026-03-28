import { IsArray, IsIn, IsOptional, IsString } from 'class-validator';

export class UpsertDsaQuestionDto {
  @IsString()
  externalId!: string;

  @IsString()
  title!: string;

  @IsIn(['Easy', 'Medium', 'Hard'])
  difficulty!: 'Easy' | 'Medium' | 'Hard';

  @IsOptional()
  @IsString()
  problemDescription?: string;

  @IsOptional()
  @IsString()
  inputDescription?: string;

  @IsOptional()
  @IsString()
  outputDescription?: string;

  @IsOptional()
  @IsString()
  constraints?: string;

  @IsOptional()
  @IsString()
  hints?: string;

  @IsOptional()
  @IsString()
  importantNotes?: string;

  @IsOptional()
  @IsString()
  timeComplexity?: string | null;

  @IsOptional()
  @IsString()
  spaceComplexity?: string | null;

  @IsOptional()
  @IsString()
  memoryComplexity?: string | null;

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  patterns?: string[];

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  tags?: string[];

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  sampleExamples?: string[];

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  testCaseInputs?: string[];

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  testCaseOutputs?: string[];
}

