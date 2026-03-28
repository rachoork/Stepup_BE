import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { CodeRunConfigController } from './code-run-config.controller';
import { CodeRunConfigEntity } from './code-run-config.entity';
import { CodeRunConfigService } from './code-run-config.service';

@Module({
  imports: [TypeOrmModule.forFeature([CodeRunConfigEntity])],
  controllers: [CodeRunConfigController],
  providers: [CodeRunConfigService],
})
export class CodeRunConfigModule {}
