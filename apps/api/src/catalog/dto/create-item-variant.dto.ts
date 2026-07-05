import { IsString, IsUUID } from 'class-validator';

export class CreateItemVariantDto {
  @IsUUID()
  categoryId: string;

  @IsString()
  name: string;

  @IsString()
  unit: string;
}
