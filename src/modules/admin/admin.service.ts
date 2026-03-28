import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, Repository } from 'typeorm';

import { AuthUser } from '../../common/types/auth-user.type';
import { AdminAuditLogEntity } from './admin-audit-log.entity';

@Injectable()
export class AdminService {
  public constructor(
    private readonly dataSource: DataSource,
    @InjectRepository(AdminAuditLogEntity)
    private readonly auditLogRepository: Repository<AdminAuditLogEntity>,
  ) {}

  public async overview(user: AuthUser): Promise<Record<string, unknown>> {
    await this.logAccess(user, '/admin/overview');
    const [users, activeUsers, submissions, drafts, questions, readiness] = await Promise.all([
      this.scalar('SELECT COUNT(*)::int AS value FROM users'),
      this.scalar(
        "SELECT COUNT(DISTINCT user_id)::int AS value FROM submissions WHERE created_at >= NOW() - INTERVAL '30 day'",
      ),
      this.scalar('SELECT COUNT(*)::int AS value FROM submissions'),
      this.scalar('SELECT COUNT(*)::int AS value FROM workspace_answers'),
      this.scalar('SELECT COUNT(*)::int AS value FROM questions'),
      this.healthSnapshot(),
    ]);

    return {
      totalUsers: users,
      activeUsers,
      totalSubmissions: submissions,
      totalDrafts: drafts,
      totalQuestions: questions,
      health: readiness,
    };
  }

  public async traffic(user: AuthUser, from: string, to: string, granularity: string): Promise<Record<string, unknown>[]> {
    await this.logAccess(user, '/admin/traffic', { from, to, granularity });
    const query = `
      SELECT bucket::date AS date, sessions::int, submissions::int
      FROM (
        SELECT date_trunc('day', updated_at) AS bucket, COUNT(*) AS sessions, 0 AS submissions
        FROM workspace_answers
        WHERE updated_at::date BETWEEN $1::date AND $2::date
        GROUP BY 1
        UNION ALL
        SELECT date_trunc('day', created_at) AS bucket, 0 AS sessions, COUNT(*) AS submissions
        FROM submissions
        WHERE created_at::date BETWEEN $1::date AND $2::date
        GROUP BY 1
      ) s
      GROUP BY 1, sessions, submissions
      ORDER BY date ASC
    `;
    return this.dataSource.query(query, [from, to]);
  }

  public async questionInterest(
    user: AuthUser,
    from: string,
    to: string,
    limit: number,
  ): Promise<Record<string, unknown>[]> {
    await this.logAccess(user, '/admin/questions/interest', { from, to, limit });
    return this.dataSource.query(
      `
      SELECT q.external_id AS "questionId", q.title, COUNT(*)::int AS interactions
      FROM questions q
      JOIN (
        SELECT question_id FROM workspace_answers WHERE updated_at::date BETWEEN $1::date AND $2::date
        UNION ALL
        SELECT question_id FROM submissions WHERE created_at::date BETWEEN $1::date AND $2::date
      ) t ON t.question_id = q.external_id
      GROUP BY q.external_id, q.title
      ORDER BY interactions DESC
      LIMIT $3
      `,
      [from, to, limit],
    );
  }

  public async usersUsage(
    user: AuthUser,
    from: string,
    to: string,
    page: number,
    pageSize: number,
  ): Promise<Record<string, unknown>[]> {
    await this.logAccess(user, '/admin/users/usage', { from, to, page, pageSize });
    const offset = (page - 1) * pageSize;
    return this.dataSource.query(
      `
      SELECT
        u.id,
        u.email,
        COALESCE(s.submissions, 0)::int AS submissions,
        COALESCE(w.drafts, 0)::int AS drafts,
        GREATEST(COALESCE(s.last_submission, '1970-01-01'::timestamp), COALESCE(w.last_draft, '1970-01-01'::timestamp)) AS "lastActive"
      FROM users u
      LEFT JOIN (
        SELECT user_id, COUNT(*) AS submissions, MAX(created_at) AS last_submission
        FROM submissions
        WHERE created_at::date BETWEEN $1::date AND $2::date
        GROUP BY user_id
      ) s ON s.user_id = u.id
      LEFT JOIN (
        SELECT user_id, COUNT(*) AS drafts, MAX(updated_at) AS last_draft
        FROM workspace_answers
        WHERE updated_at::date BETWEEN $1::date AND $2::date
        GROUP BY user_id
      ) w ON w.user_id = u.id
      ORDER BY "lastActive" DESC
      LIMIT $3 OFFSET $4
      `,
      [from, to, pageSize, offset],
    );
  }

  public async funnel(user: AuthUser, from: string, to: string): Promise<Record<string, number>> {
    await this.logAccess(user, '/admin/funnel', { from, to });
    const draft = await this.scalar(
      'SELECT COUNT(*)::int AS value FROM workspace_answers WHERE updated_at::date BETWEEN $1::date AND $2::date',
      [from, to],
    );
    const submitted = await this.scalar(
      'SELECT COUNT(*)::int AS value FROM submissions WHERE created_at::date BETWEEN $1::date AND $2::date',
      [from, to],
    );
    const validated = submitted;
    return { draft, validated, submitted };
  }

  public async categoryBreakdown(user: AuthUser, from: string, to: string): Promise<Record<string, unknown>[]> {
    await this.logAccess(user, '/admin/category-breakdown', { from, to });
    return this.dataSource.query(
      `
      SELECT category, COUNT(*)::int AS interactions
      FROM workspace_answers
      WHERE updated_at::date BETWEEN $1::date AND $2::date
      GROUP BY category
      ORDER BY interactions DESC
      `,
      [from, to],
    );
  }

  public async exportData(
    user: AuthUser,
    type: 'users' | 'traffic' | 'questions',
    from: string,
    to: string,
  ): Promise<string> {
    await this.logAccess(user, '/admin/export', { type, from, to });
    let rows: Array<Record<string, unknown>> = [];
    if (type === 'users') {
      rows = await this.usersUsage(user, from, to, 1, 10_000);
    } else if (type === 'traffic') {
      rows = await this.traffic(user, from, to, 'day');
    } else {
      rows = await this.questionInterest(user, from, to, 500);
    }

    if (rows.length === 0) {
      return '';
    }
    const headers = Object.keys(rows[0]);
    const lines = [headers.join(',')];
    for (const row of rows) {
      lines.push(headers.map((h) => JSON.stringify(row[h] ?? '')).join(','));
    }
    return lines.join('\n');
  }

  public async errors(user: AuthUser, from: string, to: string): Promise<Record<string, unknown>[]> {
    await this.logAccess(user, '/admin/errors', { from, to });
    return this.dataSource.query(
      `
      SELECT endpoint, COUNT(*)::int AS failures
      FROM admin_audit_logs
      WHERE created_at::date BETWEEN $1::date AND $2::date
        AND (metadata->>'error') IS NOT NULL
      GROUP BY endpoint
      ORDER BY failures DESC
      `,
      [from, to],
    );
  }

  public async codeRunMetrics(user: AuthUser, from: string, to: string): Promise<Record<string, unknown>> {
    await this.logAccess(user, '/admin/code-runs/metrics', { from, to });
    const [totalRuns, successRuns] = await Promise.all([
      this.scalar('SELECT COUNT(*)::int AS value FROM code_runs WHERE created_at::date BETWEEN $1::date AND $2::date', [
        from,
        to,
      ]),
      this.scalar(
        "SELECT COUNT(*)::int AS value FROM code_runs WHERE created_at::date BETWEEN $1::date AND $2::date AND status ILIKE '%accepted%'",
        [from, to],
      ),
    ]);
    return { totalRuns, successRuns };
  }

  public async codeRunQuestionInterest(user: AuthUser, from: string, to: string): Promise<Record<string, unknown>[]> {
    await this.logAccess(user, '/admin/code-runs/question-interest', { from, to });
    return this.dataSource.query(
      `
      SELECT question_id AS "questionId", COUNT(*)::int AS runs
      FROM code_runs
      WHERE created_at::date BETWEEN $1::date AND $2::date
      GROUP BY question_id
      ORDER BY runs DESC
      LIMIT 20
      `,
      [from, to],
    );
  }

  public async codeRunLanguageBreakdown(user: AuthUser, from: string, to: string): Promise<Record<string, unknown>[]> {
    await this.logAccess(user, '/admin/code-runs/language-breakdown', { from, to });
    return this.dataSource.query(
      `
      SELECT language, COUNT(*)::int AS runs
      FROM code_runs
      WHERE created_at::date BETWEEN $1::date AND $2::date
      GROUP BY language
      ORDER BY runs DESC
      `,
      [from, to],
    );
  }

  public async codeRunErrors(user: AuthUser, from: string, to: string): Promise<Record<string, unknown>[]> {
    await this.logAccess(user, '/admin/code-runs/errors', { from, to });
    return this.dataSource.query(
      `
      SELECT COALESCE(error_message, status) AS error, COUNT(*)::int AS count
      FROM code_runs
      WHERE created_at::date BETWEEN $1::date AND $2::date
        AND (error_message IS NOT NULL OR status ILIKE '%error%' OR status ILIKE '%fail%')
      GROUP BY COALESCE(error_message, status)
      ORDER BY count DESC
      `,
      [from, to],
    );
  }

  private async healthSnapshot(): Promise<Record<string, string>> {
    try {
      await this.dataSource.query('SELECT 1');
      return { db: 'ok', status: 'ready' };
    } catch {
      return { db: 'failed', status: 'not_ready' };
    }
  }

  private async scalar(query: string, params: unknown[] = []): Promise<number> {
    const result = (await this.dataSource.query(query, params)) as Array<{ value: number }>;
    return Number(result[0]?.value ?? 0);
  }

  private async logAccess(user: AuthUser, endpoint: string, metadata: Record<string, unknown> = {}): Promise<void> {
    await this.auditLogRepository.save(
      this.auditLogRepository.create({
        adminUserId: user.id,
        adminEmail: user.email,
        endpoint,
        metadata,
      }),
    );
  }
}
