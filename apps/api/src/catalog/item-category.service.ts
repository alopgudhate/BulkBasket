import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { CreateItemCategoryDto } from './dto/create-item-category.dto';
import { UpdateItemCategoryDto } from './dto/update-item-category.dto';
import { ItemCategory } from './entities/item-category.entity';

@Injectable()
export class ItemCategoryService {
  constructor(
    @InjectRepository(ItemCategory)
    private readonly categoryRepository: Repository<ItemCategory>,
  ) {}

  create(dto: CreateItemCategoryDto): Promise<ItemCategory> {
    return this.categoryRepository.save(this.categoryRepository.create(dto));
  }

  findAll(): Promise<ItemCategory[]> {
    return this.categoryRepository.find({
      relations: { variants: true },
      order: { name: 'ASC' },
    });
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
