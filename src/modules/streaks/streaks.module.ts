import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { StreaksController } from './streaks.controller';
import { StreaksService } from './streaks.service';
import { UserStreakEntity } from './user-streak.entity';

@Module({
  imports: [TypeOrmModule.forFeature([UserStreakEntity])],
  providers: [StreaksService],
  controllers: [StreaksController],
})
export class StreaksModule {}
