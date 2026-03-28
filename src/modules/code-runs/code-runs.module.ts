import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { CodeRunEntity } from './code-run.entity';
import { CodeRunsController } from './code-runs.controller';
import { CodeRunsService } from './code-runs.service';
import { Judge0LanguageEntity } from './judge0-language.entity';

@Module({
  imports: [TypeOrmModule.forFeature([CodeRunEntity, Judge0LanguageEntity])],
  controllers: [CodeRunsController],
  providers: [CodeRunsService],
})
export class CodeRunsModule {}
