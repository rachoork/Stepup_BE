import { Column, CreateDateColumn, Entity, PrimaryGeneratedColumn, UpdateDateColumn } from 'typeorm';

@Entity('tdd_content_bundles')
export class TddContentBundleEntity {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column({ type: 'varchar', unique: true })
  slug!: string;

  @Column({ type: 'jsonb', default: () => "'{}'::jsonb" })
  platform!: Record<string, unknown>;

  @Column({ type: 'jsonb', default: () => "'{}'::jsonb" })
  architecture!: Record<string, unknown>;

  @Column({ name: 'frontend_schema', type: 'jsonb', default: () => "'{}'::jsonb" })
  frontendSchema!: Record<string, unknown>;

  @Column({ name: 'mongodb_schema', type: 'jsonb', default: () => "'{}'::jsonb" })
  mongodbSchema!: Record<string, unknown>;

  @Column({ name: 'postgres_schema', type: 'jsonb', default: () => "'{}'::jsonb" })
  postgresSchema!: Record<string, unknown>;

  @Column({ name: 'api_design', type: 'jsonb', default: () => "'{}'::jsonb" })
  apiDesign!: Record<string, unknown>;

  @Column({ name: 'learning_system', type: 'jsonb', default: () => "'{}'::jsonb" })
  learningSystem!: Record<string, unknown>;

  @CreateDateColumn({ name: 'created_at', type: 'timestamp' })
  createdAt!: Date;

  @UpdateDateColumn({ name: 'updated_at', type: 'timestamp' })
  updatedAt!: Date;
}
