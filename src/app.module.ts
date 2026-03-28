import { MiddlewareConsumer, Module, NestModule } from '@nestjs/common';
import { APP_GUARD } from '@nestjs/core';
import { ConfigModule } from '@nestjs/config';
import { ThrottlerGuard, ThrottlerModule } from '@nestjs/throttler';
import { TypeOrmModule } from '@nestjs/typeorm';

import { RequestIdMiddleware } from './common/middleware/request-id.middleware';
import { AdminModule } from './modules/admin/admin.module';
import { AuthModule } from './modules/auth/auth.module';
import { CodeRunConfigModule } from './modules/code-run-config/code-run-config.module';
import { CodeRunsModule } from './modules/code-runs/code-runs.module';
import { CodeSnapshotsModule } from './modules/code-snapshots/code-snapshots.module';
import { AiValidationModule } from './modules/ai-validation/ai-validation.module';
import { DsaProgressModule } from './modules/dsa-progress/dsa-progress.module';
import { DsaQuestionsModule } from './modules/dsa-questions/dsa-questions.module';
import { HealthModule } from './modules/health/health.module';
import { QuestionsModule } from './modules/questions/questions.module';
import { SettingsModule } from './modules/settings/settings.module';
import { StreaksModule } from './modules/streaks/streaks.module';
import { SubmissionsModule } from './modules/submissions/submissions.module';
import { TechnicalDeepDivesModule } from './modules/technical-deep-dives/technical-deep-dives.module';
import { TechQuestionsModule } from './modules/tech-questions/tech-questions.module';
import { UsersModule } from './modules/users/users.module';
import { WorkspaceAnswersModule } from './modules/workspace-answers/workspace-answers.module';
import databaseConfig from './config/database.config';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      load: [databaseConfig],
    }),
    ThrottlerModule.forRoot([
      {
        ttl: 60_000,
        limit: 120,
      },
    ]),
    TypeOrmModule.forRootAsync({
      useFactory: () => ({
        type: 'postgres',
        host: process.env.DB_HOST ?? 'localhost',
        port: Number(process.env.DB_PORT ?? 5432),
        username: process.env.DB_USER ?? 'postgres',
        password: process.env.DB_PASSWORD ?? 'postgres',
        database: process.env.DB_NAME ?? 'stepup',
        autoLoadEntities: true,
        synchronize: false,
        logging: false,
      }),
    }),
    HealthModule,
    AuthModule,
    AdminModule,
    CodeSnapshotsModule,
    CodeRunsModule,
    CodeRunConfigModule,
    UsersModule,
    QuestionsModule,
    DsaQuestionsModule,
    WorkspaceAnswersModule,
    SubmissionsModule,
    TechQuestionsModule,
    TechnicalDeepDivesModule,
    DsaProgressModule,
    SettingsModule,
    StreaksModule,
    AiValidationModule,
  ],
  providers: [
    {
      provide: APP_GUARD,
      useClass: ThrottlerGuard,
    },
  ],
})
export class AppModule implements NestModule {
  public configure(consumer: MiddlewareConsumer): void {
    consumer.apply(RequestIdMiddleware).forRoutes('*');
  }
}
