import { PartialType } from '@nestjs/mapped-types';
import { IsEnum, IsOptional } from 'class-validator';
import { ItemVariantStatus } from '../entities/item-variant.entity';
import { CreateItemVariantDto } from './create-item-variant.dto';

export class UpdateItemVariantDto extends PartialType(CreateItemVariantDto) {
  @IsOptional()
  @IsEnum(ItemVariantStatus)
  status?: ItemVariantStatus;
}
