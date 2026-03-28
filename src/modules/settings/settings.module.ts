import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { SettingsController } from './settings.controller';
import { SettingsService } from './settings.service';
import { UserSettingsEntity } from './user-settings.entity';

@Module({
  imports: [TypeOrmModule.forFeature([UserSettingsEntity])],
  providers: [SettingsService],
  controllers: [SettingsController],
  exports: [SettingsService],
})
export class SettingsModule {}
