import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';

import { UserSettingsEntity } from './user-settings.entity';

interface UpsertSettingsInput {
  userId: string;
  theme?: string;
  apiKey?: string | null;
  model?: string;
  targetLevel?: string;
  customModel?: string | null;
  useCustomModel?: boolean;
  aiProvider?: string;
}

@Injectable()
export class SettingsService {
  public constructor(
    @InjectRepository(UserSettingsEntity)
    private readonly repository: Repository<UserSettingsEntity>,
  ) {}

  public async upsert(input: UpsertSettingsInput): Promise<UserSettingsEntity> {
    await this.repository.upsert(
      {
        userId: input.userId,
        theme: input.theme ?? 'light',
        apiKey: input.apiKey ?? null,
        model: input.model ?? 'google/gemini-2.0-flash-001',
        targetLevel: input.targetLevel ?? 'Senior',
        customModel: input.customModel ?? null,
        useCustomModel: input.useCustomModel ?? false,
        aiProvider: input.aiProvider ?? 'openrouter',
      },
      ['userId'],
    );
    return this.repository.findOneByOrFail({ userId: input.userId });
  }

  public getByUser(userId: string): Promise<UserSettingsEntity | null> {
    return this.repository.findOne({ where: { userId } });
  }
}
