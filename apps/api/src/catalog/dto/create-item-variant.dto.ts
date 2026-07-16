import { IsEnum, IsNumber, IsString, IsUUID, Min } from 'class-validator';
import { ItemUnit } from '../entities/item-variant.entity';

export class CreateItemVariantDto {
  @IsUUID()
  categoryId: string;

  @IsString()
  name: string;

  @IsEnum(ItemUnit)
  unit: ItemUnit;

  @IsNumber()
  @Min(0.001)
  step: number;
}
