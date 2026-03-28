import { Column, CreateDateColumn, Entity, Index, PrimaryGeneratedColumn } from 'typeorm';

@Entity('submissions')
@Index(['userId', 'questionId', 'createdAt'])
export class SubmissionEntity {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column({ name: 'user_id', type: 'uuid' })
  userId!: string;

  @Column({ name: 'question_id', type: 'varchar' })
  questionId!: string;

  @Column({ type: 'jsonb' })
  answers!: Record<string, unknown>;

  @Column({ type: 'integer' })
  score!: number;

  @Column({ name: 'validation_summary', type: 'jsonb' })
  validationSummary!: Array<Record<string, unknown>>;

  @CreateDateColumn({ name: 'created_at' })
  createdAt!: Date;
}
