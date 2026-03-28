import { Column, Entity, PrimaryColumn } from 'typeorm';

@Entity('user_settings')
export class UserSettingsEntity {
  @PrimaryColumn({ name: 'user_id', type: 'uuid' })
  userId!: string;

  @Column({ type: 'varchar', default: 'light' })
  theme!: string;

  @Column({ name: 'api_key', type: 'text', nullable: true })
  apiKey!: string | null;

  @Column({ type: 'varchar', default: 'google/gemini-2.0-flash-001' })
  model!: string;

  @Column({ name: 'custom_model', type: 'varchar', nullable: true })
  customModel!: string | null;

  @Column({ name: 'use_custom_model', type: 'boolean', default: false })
  useCustomModel!: boolean;

  @Column({ name: 'ai_provider', type: 'varchar', default: 'openrouter' })
  aiProvider!: string;

  @Column({ name: 'target_level', type: 'varchar', default: 'Senior' })
  targetLevel!: string;
}
