import { Column, CreateDateColumn, Entity, PrimaryGeneratedColumn, UpdateDateColumn } from 'typeorm';

@Entity('code_runs')
export class CodeRunEntity {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column({ name: 'user_id', type: 'uuid' })
  userId!: string;

  @Column({ name: 'question_id', type: 'varchar' })
  questionId!: string;

  @Column({ type: 'varchar' })
  language!: string;

  @Column({ name: 'source_code', type: 'text' })
  sourceCode!: string;

  @Column({ type: 'text', nullable: true })
  stdin!: string | null;

  @Column({ type: 'varchar', default: 'queued' })
  status!: string;

  @Column({ type: 'text', nullable: true })
  stdout!: string | null;

  @Column({ type: 'text', nullable: true })
  stderr!: string | null;

  @Column({ name: 'compile_output', type: 'text', nullable: true })
  compileOutput!: string | null;

  @Column({ name: 'time_ms', type: 'int', nullable: true })
  timeMs!: number | null;

  @Column({ name: 'memory_kb', type: 'int', nullable: true })
  memoryKb!: number | null;

  @Column({ type: 'varchar', default: 'mock' })
  provider!: string;

  @Column({ name: 'provider_run_id', type: 'varchar', nullable: true })
  providerRunId!: string | null;

  @Column({ name: 'error_message', type: 'text', nullable: true })
  errorMessage!: string | null;

  @CreateDateColumn({ name: 'created_at' })
  createdAt!: Date;

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt!: Date;
}
