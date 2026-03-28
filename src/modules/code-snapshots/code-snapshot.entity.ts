import { Column, Entity, Index, PrimaryGeneratedColumn, UpdateDateColumn } from 'typeorm';

@Entity('code_snapshots')
@Index(['userId', 'questionId', 'language'], { unique: true })
export class CodeSnapshotEntity {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column({ name: 'user_id', type: 'uuid' })
  userId!: string;

  @Column({ name: 'question_id', type: 'varchar' })
  questionId!: string;

  @Column({ type: 'varchar' })
  language!: string;

  @Column({ type: 'text' })
  code!: string;

  @Column({ type: 'jsonb', default: {} })
  metadata!: Record<string, unknown>;

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt!: Date;
}
