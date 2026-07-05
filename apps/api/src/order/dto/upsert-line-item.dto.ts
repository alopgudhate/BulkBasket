import { IsInt, IsUUID, Min } from 'class-validator';

export class UpsertLineItemDto {
  @IsUUID()
  itemVariantId: string;

  @IsInt()
  @Min(0)
  quantity: number;
}
