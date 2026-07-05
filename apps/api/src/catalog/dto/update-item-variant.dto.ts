import { PartialType } from '@nestjs/mapped-types';
import { CreateItemVariantDto } from './create-item-variant.dto';

export class UpdateItemVariantDto extends PartialType(CreateItemVariantDto) {}
