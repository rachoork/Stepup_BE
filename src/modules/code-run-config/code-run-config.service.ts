import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';

import { CodeRunConfigEntity } from './code-run-config.entity';

interface UpsertCodeRunConfigInput {
  userId: string;
  preferredLanguage?: string;
  editorTheme?: string;
  fontSize?: number;
  tabSize?: number;
  additional?: Record<string, unknown>;
}

@Injectable()
export class CodeRunConfigService {
  public constructor(
    @InjectRepository(CodeRunConfigEntity)
    private readonly repository: Repository<CodeRunConfigEntity>,
  ) {}

  public async upsert(input: UpsertCodeRunConfigInput): Promise<CodeRunConfigEntity> {
    const existing = await this.repository.findOne({ where: { userId: input.userId } });
    if (existing) {
      existing.preferredLanguage = input.preferredLanguage ?? null;
      existing.editorTheme = input.editorTheme ?? null;
      existing.fontSize = input.fontSize ?? null;
      existing.tabSize = input.tabSize ?? null;
      existing.additional = input.additional ?? {};
      return this.repository.save(existing);
    }
    return this.repository.save(
      this.repository.create({
        userId: input.userId,
        preferredLanguage: input.preferredLanguage ?? null,
        editorTheme: input.editorTheme ?? null,
        fontSize: input.fontSize ?? null,
        tabSize: input.tabSize ?? null,
        additional: input.additional ?? {},
      }),
    );
  }

  public getByUser(userId: string): Promise<CodeRunConfigEntity | null> {
    return this.repository.findOne({ where: { userId } });
  }
}
