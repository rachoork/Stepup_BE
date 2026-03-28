import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';

import { CreateUserDto } from './dto/create-user.dto';
import { UserEntity } from './user.entity';

@Injectable()
export class UsersService {
  public constructor(
    @InjectRepository(UserEntity)
    private readonly usersRepository: Repository<UserEntity>,
  ) {}

  public create(dto: CreateUserDto): Promise<UserEntity> {
    const user = this.usersRepository.create({ email: dto.email });
    return this.usersRepository.save(user);
  }

  public findAll(): Promise<UserEntity[]> {
    return this.usersRepository.find({ order: { createdAt: 'DESC' } });
  }

  public findByEmail(email: string): Promise<UserEntity | null> {
    return this.usersRepository.findOne({ where: { email } });
  }

  public async findOrCreateByEmail(email: string): Promise<UserEntity> {
    const existing = await this.findByEmail(email);
    if (existing) {
      return existing;
    }
    return this.create({ email });
  }

  public async findOneOrThrow(id: string): Promise<UserEntity> {
    const user = await this.usersRepository.findOne({ where: { id } });
    if (!user) {
      throw new NotFoundException(`User ${id} not found`);
    }
    return user;
  }
}
