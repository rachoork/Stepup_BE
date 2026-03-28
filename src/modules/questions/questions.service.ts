import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';

import { CreateQuestionDto } from './dto/create-question.dto';
import { UpdateQuestionDto } from './dto/update-question.dto';
import { QuestionEntity } from './question.entity';

@Injectable()
export class QuestionsService {
  public constructor(
    @InjectRepository(QuestionEntity)
    private readonly questionsRepository: Repository<QuestionEntity>,
  ) {}

  /**
   * Upserts by primary key so Author / interview flows can POST after the server
   * already inserted an AI row without duplicate-key errors.
   */
  public async create(dto: CreateQuestionDto): Promise<QuestionEntity> {
    let entity = await this.questionsRepository.findOne({ where: { id: dto.id } });
    if (!entity) {
      entity = this.questionsRepository.create(dto);
    } else {
      Object.assign(entity, dto);
    }
    return this.questionsRepository.save(entity);
  }

  public findAll(page = 1, limit = 50): Promise<[QuestionEntity[], number]> {
    const safeLimit = Math.min(100, Math.max(1, limit));
    return this.questionsRepository.findAndCount({
      order: { title: 'ASC' },
      skip: (page - 1) * safeLimit,
      take: safeLimit,
    });
  }

  public async findOneOrThrow(id: string): Promise<QuestionEntity> {
    const question = await this.questionsRepository.findOne({ where: { id } });
    if (!question) {
      throw new NotFoundException(`Question ${id} not found`);
    }
    return question;
  }

  public async update(id: string, dto: UpdateQuestionDto): Promise<QuestionEntity> {
    const question = await this.findOneOrThrow(id);
    Object.assign(question, dto);
    return this.questionsRepository.save(question);
  }

  public async remove(id: string): Promise<void> {
    const question = await this.findOneOrThrow(id);
    await this.questionsRepository.remove(question);
  }
}
