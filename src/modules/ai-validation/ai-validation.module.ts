import { Module } from '@nestjs/common';

import { AiValidationController } from './ai-validation.controller';
import { AiValidationService } from './ai-validation.service';

@Module({
  controllers: [AiValidationController],
  providers: [AiValidationService],
})
export class AiValidationModule {}
