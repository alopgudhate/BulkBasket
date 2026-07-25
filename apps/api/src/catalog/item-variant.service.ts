import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { CreateItemVariantDto } from './dto/create-item-variant.dto';
import { UpdateItemVariantDto } from './dto/update-item-variant.dto';
import { ItemUnit, ItemVariant, ItemVariantStatus } from './entities/item-variant.entity';

@Injectable()
export class ItemVariantService {
  constructor(
    @InjectRepository(ItemVariant)
    private readonly variantRepository: Repository<ItemVariant>,
  ) {}

  create(dto: CreateItemVariantDto): Promise<ItemVariant> {
    return this.variantRepository.save(
      this.variantRepository.create({
        ...dto,
        step: dto.unit === ItemUnit.PIECE ? 1 : dto.step,
      }),
    );
  }

  // Residents/vendors only ever see active items; admin's catalog page passes
  // includeInactive=true to manage retired ones too.
  findAll(categoryId?: string, includeInactive?: boolean): Promise<ItemVariant[]> {
    return this.variantRepository.find({
      where: {
        ...(categoryId ? { categoryId } : {}),
        ...(includeInactive ? {} : { status: ItemVariantStatus.ACTIVE }),
      },
      order: { name: 'ASC' },
    });
  }

  async findOne(id: string): Promise<ItemVariant> {
    const variant = await this.variantRepository.findOne({ where: { id } });
    if (!variant) {
      throw new NotFoundException(`ItemVariant ${id} not found`);
    }
    return variant;
  }

  async update(id: string, dto: UpdateItemVariantDto): Promise<ItemVariant> {
    const variant = await this.findOne(id);
    Object.assign(variant, dto);
    if (variant.unit === ItemUnit.PIECE) {
      variant.step = 1;
    }
    return this.variantRepository.save(variant);
  }

  async remove(id: string): Promise<void> {
    const variant = await this.findOne(id);
    await this.variantRepository.remove(variant);
  }
}
