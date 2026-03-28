import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';

import { UserStreakEntity } from './user-streak.entity';

interface UpsertStreakInput {
  userId: string;
  currentStreak: number;
  longestStreak: number;
  totalSessions: number;
  lastPracticeDate: string | null;
}

@Injectable()
export class StreaksService {
  public constructor(
    @InjectRepository(UserStreakEntity)
    private readonly repository: Repository<UserStreakEntity>,
  ) {}

  public async upsert(input: UpsertStreakInput): Promise<UserStreakEntity> {
    const existing = await this.repository.findOne({ where: { userId: input.userId } });
    const today = input.lastPracticeDate ?? new Date().toISOString().slice(0, 10);

    if (existing) {
      // Idempotent same-day update: keep counters from increasing multiple times in a day.
      if (existing.lastPracticeDate === today) {
        await this.repository.upsert(
          {
            userId: input.userId,
            currentStreak: existing.currentStreak,
            longestStreak: Math.max(existing.longestStreak, input.longestStreak),
            totalSessions: existing.totalSessions,
            lastPracticeDate: existing.lastPracticeDate,
          },
          ['userId'],
        );
      } else {
        const previous = existing.lastPracticeDate ? new Date(existing.lastPracticeDate) : null;
        const current = new Date(today);
        const dayDiff = previous ? Math.floor((current.getTime() - previous.getTime()) / 86_400_000) : null;
        const nextCurrentStreak = dayDiff === 1 ? existing.currentStreak + 1 : 1;

        await this.repository.upsert(
          {
            userId: input.userId,
            currentStreak: nextCurrentStreak,
            longestStreak: Math.max(existing.longestStreak, nextCurrentStreak),
            totalSessions: existing.totalSessions + 1,
            lastPracticeDate: today,
          },
          ['userId'],
        );
      }
      return this.repository.findOneByOrFail({ userId: input.userId });
    }

    await this.repository.upsert(
      {
        userId: input.userId,
        currentStreak: 1,
        longestStreak: Math.max(1, input.longestStreak),
        totalSessions: Math.max(1, input.totalSessions),
        lastPracticeDate: today,
      },
      ['userId'],
    );
    return this.repository.findOneByOrFail({ userId: input.userId });
  }

  public getByUser(userId: string): Promise<UserStreakEntity | null> {
    return this.repository.findOne({ where: { userId } });
  }
}
