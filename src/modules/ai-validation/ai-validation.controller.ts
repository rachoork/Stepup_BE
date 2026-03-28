import { Body, Controller, Post } from '@nestjs/common';
import { IsObject, IsOptional, IsString } from 'class-validator';

import { AiValidationService, ValidateResult } from './ai-validation.service';

class ValidateRequestDto {
  @IsOptional()
  @IsString()
  apiKey?: string;

  @IsOptional()
  @IsString()
  model?: string;

  @IsString()
  questionContext!: string;

  @IsString()
  rubric!: string;

  @IsObject()
  answer!: Record<string, unknown>;
}

@Controller('ai-validation')
export class AiValidationController {
  public constructor(private readonly service: AiValidationService) {}

  @Post()
  public validate(@Body() dto: ValidateRequestDto): Promise<ValidateResult> {
    return this.service.validate(dto);
  }
}
