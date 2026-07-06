import { IsNumber, IsUUID, Min } from 'class-validator';

export class UpsertLineItemDto {
  @IsUUID()
  itemVariantId: string;

  @IsNumber()
  @Min(0)
  quantity: number;
}
