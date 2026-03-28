import { Column, Entity, PrimaryGeneratedColumn } from 'typeorm';

@Entity('judge0_languages')
export class Judge0LanguageEntity {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column({ type: 'varchar', unique: true })
  language!: string;

  @Column({ name: 'language_id', type: 'int', unique: true })
  languageId!: number;
}
