import { Controller, Get } from '@nestjs/common';
import { DataSource } from 'typeorm';

@Controller()
export class ReadinessController {
  public constructor(private readonly dataSource: DataSource) {}

  @Get('readiness')
  public async readiness(): Promise<{
    status: 'ready' | 'not_ready';
    checks: { db: 'ok' | 'failed'; aiProvider: 'configured' | 'not_configured' };
  }> {
    try {
      await this.dataSource.query('SELECT 1');
      return {
        status: 'ready',
        checks: {
          db: 'ok',
          aiProvider: process.env.OPENROUTER_API_KEY ? 'configured' : 'not_configured',
        },
      };
    } catch {
      return {
        status: 'not_ready',
        checks: {
          db: 'failed',
          aiProvider: process.env.OPENROUTER_API_KEY ? 'configured' : 'not_configured',
        },
      };
    }
  }
}
