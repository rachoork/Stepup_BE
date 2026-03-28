import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';

import { QuestionCategory } from '../../common/enums';
import { WorkspaceAnswerEntity } from './workspace-answer.entity';

export interface UpsertWorkspaceAnswerInput {
  userId: string;
  questionId: string;
  category: QuestionCategory;
  answers: Record<string, unknown>;
}

@Injectable()
export class WorkspaceAnswersService {
  public constructor(
    @InjectRepository(WorkspaceAnswerEntity)
    private readonly repository: Repository<WorkspaceAnswerEntity>,
  ) {}

  public async upsert(input: UpsertWorkspaceAnswerInput): Promise<WorkspaceAnswerEntity> {
    const existing = await this.repository.findOne({
      where: { userId: input.userId, questionId: input.questionId },
    });

    if (existing) {
      existing.category = input.category;
      existing.answers = input.answers;
      return this.repository.save(existing);
    }

    return this.repository.save(this.repository.create(input));
  }

  public listByUser(userId: string): Promise<WorkspaceAnswerEntity[]> {
    return this.repository.find({ where: { userId }, order: { updatedAt: 'DESC' } });
  }

  public getByQuestion(userId: string, questionId: string): Promise<WorkspaceAnswerEntity | null> {
    return this.repository.findOne({ where: { userId, questionId } });
  }
}
