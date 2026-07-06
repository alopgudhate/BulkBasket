import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import * as bcrypt from 'bcrypt';
import { Repository } from 'typeorm';
import { CreateDistributorDto } from './dto/create-distributor.dto';
import { UpdateDistributorDto } from './dto/update-distributor.dto';
import { Distributor } from './entities/distributor.entity';

@Injectable()
export class DistributorService {
  constructor(
    @InjectRepository(Distributor)
    private readonly distributorRepository: Repository<Distributor>,
  ) {}

  async create(dto: CreateDistributorDto): Promise<Distributor> {
    const passwordHash = await bcrypt.hash(dto.password, 10);
    return this.distributorRepository.save(
      this.distributorRepository.create({
        name: dto.name,
        mobile: dto.mobile,
        passwordHash,
      }),
    );
  }

  findAll(): Promise<Distributor[]> {
    return this.distributorRepository.find({ order: { createdAt: 'DESC' } });
  }

  async findOne(id: string): Promise<Distributor> {
    const distributor = await this.distributorRepository.findOne({
      where: { id },
    });
    if (!distributor) {
      throw new NotFoundException(`Distributor ${id} not found`);
    }
    return distributor;
  }

  async update(id: string, dto: UpdateDistributorDto): Promise<Distributor> {
    const distributor = await this.findOne(id);
    if (dto.name) distributor.name = dto.name;
    if (dto.mobile) distributor.mobile = dto.mobile;
    if (dto.password)
      distributor.passwordHash = await bcrypt.hash(dto.password, 10);
    return this.distributorRepository.save(distributor);
  }

  async remove(id: string): Promise<void> {
    const distributor = await this.findOne(id);
    await this.distributorRepository.remove(distributor);
  }
}
