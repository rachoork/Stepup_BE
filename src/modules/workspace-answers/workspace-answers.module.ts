import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { WorkspaceAnswerEntity } from './workspace-answer.entity';
import { WorkspaceAnswersController } from './workspace-answers.controller';
import { WorkspaceAnswersService } from './workspace-answers.service';

@Module({
  imports: [TypeOrmModule.forFeature([WorkspaceAnswerEntity])],
  controllers: [WorkspaceAnswersController],
  providers: [WorkspaceAnswersService],
})
export class WorkspaceAnswersModule {}
