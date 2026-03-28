import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { TddContentBundleEntity } from './tdd-content-bundle.entity';
import { TddQuestionEntity } from './tdd-question.entity';
import { TechnicalDeepDivesController } from './technical-deep-dives.controller';
import { TechnicalDeepDivesService } from './technical-deep-dives.service';

@Module({
  imports: [TypeOrmModule.forFeature([TddQuestionEntity, TddContentBundleEntity])],
  controllers: [TechnicalDeepDivesController],
  providers: [TechnicalDeepDivesService],
})
export class TechnicalDeepDivesModule {}
