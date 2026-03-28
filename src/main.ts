import { Logger, ValidationPipe } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import compression from 'compression';
import cookieParser from 'cookie-parser';
import express from 'express';
import helmet from 'helmet';

import { AppModule } from './app.module';
import { HttpExceptionFilter } from './common/errors/http-exception.filter';
import { configureSwagger } from './swagger/configure-swagger';

async function bootstrap(): Promise<void> {
  const corsOrigins = (process.env.CORS_ORIGINS ?? '*')
    .split(',')
    .map((origin) => origin.trim());
  const app = await NestFactory.create(AppModule, {
    cors:
      corsOrigins.length === 1 && corsOrigins[0] === '*'
        ? true
        : {
            origin: corsOrigins,
            credentials: true,
          },
  });

  app.use(helmet());
  app.use(cookieParser());
  app.use(express.json({ limit: process.env.REQUEST_BODY_LIMIT ?? '1mb' }));
  app.use(compression());
  app.setGlobalPrefix('api/v1');
  app.useGlobalFilters(new HttpExceptionFilter());
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      transform: true,
      forbidNonWhitelisted: true,
    }),
  );

  configureSwagger(app);

  const port = process.env.PORT ? Number(process.env.PORT) : 3000;
  await app.listen(port);
  const base = `http://localhost:${port}/api/v1`;
  Logger.log(`Listening on port ${port}`, 'Bootstrap');
  Logger.log(`OpenAPI docs: ${base}/docs`, 'Bootstrap');
  Logger.log(`AI questions: POST ${base}/questions/ai/generate (alias: .../ai/next)`, 'Bootstrap');
}

void bootstrap();
