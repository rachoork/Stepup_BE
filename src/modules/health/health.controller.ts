import { Controller, Get } from '@nestjs/common';
import { DataSource } from 'typeorm';

@Controller('health')
export class HealthController {
  public constructor(private readonly dataSource: DataSource) {}

  @Get()
  public check(): { status: string; timestamp: string } {
    return { status: 'ok', timestamp: new Date().toISOString() };
  }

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
