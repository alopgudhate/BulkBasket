import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { OrderCycleService } from '../order/order-cycle.service';
import { CreateSocietyDto } from './dto/create-society.dto';
import { UpdateSocietyDto } from './dto/update-society.dto';
import { Society, SocietyStatus } from './entities/society.entity';

@Injectable()
export class SocietyService {
  constructor(
    @InjectRepository(Society)
    private readonly societyRepository: Repository<Society>,
    private readonly orderCycleService: OrderCycleService,
  ) {}

  async create(createSocietyDto: CreateSocietyDto): Promise<Society> {
    const society = await this.societyRepository.save(
      this.societyRepository.create(createSocietyDto),
    );
    await this.orderCycleService.open({ societyId: society.id });
    return society;
  }

  findAll(): Promise<Society[]> {
    return this.societyRepository.find({ order: { createdAt: 'DESC' } });
  }

  findServiceable(pincode: string): Promise<Society[]> {
    return this.societyRepository.find({
      where: { pincode, status: SocietyStatus.ACTIVE },
      order: { name: 'ASC' },
    });
  }

  async findOne(id: string): Promise<Society> {
    const society = await this.societyRepository.findOne({ where: { id } });
    if (!society) {
      throw new NotFoundException(`Society ${id} not found`);
    }
    return society;
  }

  async update(
    id: string,
    updateSocietyDto: UpdateSocietyDto,
  ): Promise<Society> {
    const society = await this.findOne(id);
    Object.assign(society, updateSocietyDto);
    return this.societyRepository.save(society);
  }

  async remove(id: string): Promise<void> {
    const society = await this.findOne(id);
    await this.societyRepository.remove(society);
  }
}
