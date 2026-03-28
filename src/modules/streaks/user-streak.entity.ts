import { Column, Entity, PrimaryColumn } from 'typeorm';

@Entity('user_streaks')
export class UserStreakEntity {
  @PrimaryColumn({ name: 'user_id', type: 'uuid' })
  userId!: string;

  @Column({ name: 'current_streak', type: 'integer', default: 0 })
  currentStreak!: number;

  @Column({ name: 'longest_streak', type: 'integer', default: 0 })
  longestStreak!: number;

  @Column({ name: 'total_sessions', type: 'integer', default: 0 })
  totalSessions!: number;

  @Column({ name: 'last_practice_date', type: 'date', nullable: true })
  lastPracticeDate!: string | null;
}
