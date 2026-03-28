import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { CodeSnapshotEntity } from './code-snapshot.entity';
import { CodeSnapshotsController } from './code-snapshots.controller';
import { CodeSnapshotsService } from './code-snapshots.service';

@Module({
  imports: [TypeOrmModule.forFeature([CodeSnapshotEntity])],
  controllers: [CodeSnapshotsController],
  providers: [CodeSnapshotsService],
})
export class CodeSnapshotsModule {}
