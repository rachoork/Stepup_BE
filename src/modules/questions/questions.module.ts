import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { QuestionEntity } from './question.entity';
import { QuestionsAiService } from './questions-ai.service';
import { QuestionsController } from './questions.controller';
import { QuestionsService } from './questions.service';

@Module({
  imports: [TypeOrmModule.forFeature([QuestionEntity])],
  providers: [QuestionsService, QuestionsAiService],
  controllers: [QuestionsController],
  exports: [QuestionsAiService],
})
export class QuestionsModule {}
