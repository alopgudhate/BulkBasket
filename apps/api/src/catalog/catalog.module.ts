import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ItemCategory } from './entities/item-category.entity';
import { ItemVariant } from './entities/item-variant.entity';
import { ItemCategoryController } from './item-category.controller';
import { ItemCategoryService } from './item-category.service';
import { ItemVariantController } from './item-variant.controller';
import { ItemVariantService } from './item-variant.service';

@Module({
  imports: [TypeOrmModule.forFeature([ItemCategory, ItemVariant])],
  controllers: [ItemCategoryController, ItemVariantController],
  providers: [ItemCategoryService, ItemVariantService],
})
export class CatalogModule {}
