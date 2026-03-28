import { Column, Entity, PrimaryColumn, UpdateDateColumn } from 'typeorm';

@Entity('code_run_configs')
export class CodeRunConfigEntity {
  @PrimaryColumn({ name: 'user_id', type: 'uuid' })
  userId!: string;

  @Column({ name: 'preferred_language', type: 'varchar', nullable: true })
  preferredLanguage!: string | null;

  @Column({ name: 'editor_theme', type: 'varchar', nullable: true })
  editorTheme!: string | null;

  @Column({ name: 'font_size', type: 'int', nullable: true })
  fontSize!: number | null;

  @Column({ name: 'tab_size', type: 'int', nullable: true })
  tabSize!: number | null;

  @Column({ type: 'jsonb', default: {} })
  additional!: Record<string, unknown>;

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt!: Date;
}
