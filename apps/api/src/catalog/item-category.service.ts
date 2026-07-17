import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { CreateItemCategoryDto } from './dto/create-item-category.dto';
import { UpdateItemCategoryDto } from './dto/update-item-category.dto';
import { ItemCategory } from './entities/item-category.entity';
import { ItemVariantStatus } from './entities/item-variant.entity';

@Injectable()
export class ItemCategoryService {
  constructor(
    @InjectRepository(ItemCategory)
    private readonly categoryRepository: Repository<ItemCategory>,
  ) {}

  create(dto: CreateItemCategoryDto): Promise<ItemCategory> {
    return this.categoryRepository.save(this.categoryRepository.create(dto));
  }

  // Residents/vendors only ever see active variants nested under each
  // category; admin's catalog page passes includeInactive=true to manage
  // retired ones too.
  async findAll(includeInactive?: boolean): Promise<ItemCategory[]> {
    const categories = await this.categoryRepository.find({
      relations: { variants: true },
      order: { name: 'ASC' },
    });
    if (includeInactive) {
      return categories;
    }
    return categories.map((category) => ({
      ...category,
      variants: category.variants.filter(
        (variant) => variant.status === ItemVariantStatus.ACTIVE,
      ),
    }));
  }

  async findOne(id: string): Promise<ItemCategory> {
    const category = await this.categoryRepository.findOne({
      where: { id },
      relations: { variants: true },
    });
    if (!category) {
      throw new NotFoundException(`ItemCategory ${id} not found`);
    }
    return category;
  }

  async update(id: string, dto: UpdateItemCategoryDto): Promise<ItemCategory> {
    const category = await this.findOne(id);
    Object.assign(category, dto);
    return this.categoryRepository.save(category);
  }

  async remove(id: string): Promise<void> {
    const category = await this.findOne(id);
    await this.categoryRepository.remove(category);
  }
}
