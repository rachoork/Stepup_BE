import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { QuestionsModule } from '../questions/questions.module';
import { AdminAuditLogEntity } from './admin-audit-log.entity';
import { AdminController } from './admin.controller';
import { AdminService } from './admin.service';
import { QuestionBankImportService } from './question-bank-import.service';
import { SuperAdminGuard } from './super-admin.guard';
import { UserRoleEntity } from './user-role.entity';

@Module({
  imports: [TypeOrmModule.forFeature([AdminAuditLogEntity, UserRoleEntity]), QuestionsModule],
  controllers: [AdminController],
  providers: [AdminService, SuperAdminGuard, QuestionBankImportService],
})
export class AdminModule {}
