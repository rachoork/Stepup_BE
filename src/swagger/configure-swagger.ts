import { INestApplication } from '@nestjs/common';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';

export function configureSwagger(app: INestApplication): void {
  const config = new DocumentBuilder()
    .setTitle('StepUp Backend API')
    .setDescription(
      'StepUp backend: authentication, DSA bank, SQL/NoSQL tech questions, Tech DeepDive (system design), submissions, and admin imports.',
    )
    .setVersion('1.0')
    .addBearerAuth(
      { type: 'http', scheme: 'bearer', bearerFormat: 'JWT', description: 'JWT from POST /auth/login' },
      'bearer',
    )
    .addTag('auth', 'Login and current user')
    .addTag('health', 'Liveness and readiness')
    .addTag('users', 'User accounts')
    .addTag('questions', 'Curated and AI-assisted questions')
    .addTag('dsa-questions', 'DSA question bank')
    .addTag('tech-questions', 'SQL / NoSQL tech interview bank')
    .addTag('technical-deep-dives', 'Tech DeepDive system-design corpus')
    .addTag('submissions', 'User submissions and comments')
    .addTag('code-runs', 'Code execution runs')
    .addTag('code-snapshots', 'Saved code snapshots')
    .addTag('code-run-config', 'Per-user run configuration')
    .addTag('workspace-answers', 'Workspace answer storage')
    .addTag('dsa-progress', 'DSA progress tracking')
    .addTag('settings', 'User settings')
    .addTag('streaks', 'Learning streaks')
    .addTag('ai-validation', 'AI validation')
    .addTag('admin', 'Super-admin operations and imports')
    .build();

  const document = SwaggerModule.createDocument(app, config, {
    operationIdFactory: (_controllerKey: string, methodKey: string) => methodKey,
  });
  SwaggerModule.setup('api/v1/docs', app, document, {
    swaggerOptions: { persistAuthorization: true },
    customSiteTitle: 'StepUp API Docs',
  });
}
