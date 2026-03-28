import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { DsaProgressController } from './dsa-progress.controller';
import { DsaProgressEntity } from './dsa-progress.entity';
import { DsaProgressService } from './dsa-progress.service';

@Module({
  imports: [TypeOrmModule.forFeature([DsaProgressEntity])],
  providers: [DsaProgressService],
  controllers: [DsaProgressController],
})
export class DsaProgressModule {}
