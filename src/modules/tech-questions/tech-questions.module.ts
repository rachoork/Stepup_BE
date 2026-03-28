import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { TechQuestionEntity } from './tech-question.entity';
import { TechQuestionsController } from './tech-questions.controller';
import { TechQuestionsService } from './tech-questions.service';

@Module({
  imports: [TypeOrmModule.forFeature([TechQuestionEntity])],
  controllers: [TechQuestionsController],
  providers: [TechQuestionsService],
})
export class TechQuestionsModule {}

