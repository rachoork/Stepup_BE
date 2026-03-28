import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { DsaQuestionEntity } from './dsa-question.entity';
import { DsaQuestionsController } from './dsa-questions.controller';
import { DsaQuestionsService } from './dsa-questions.service';

@Module({
  imports: [TypeOrmModule.forFeature([DsaQuestionEntity])],
  providers: [DsaQuestionsService],
  controllers: [DsaQuestionsController],
})
export class DsaQuestionsModule {}
