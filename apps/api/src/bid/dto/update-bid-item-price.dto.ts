import { IsNumber, Min } from 'class-validator';

export class UpdateBidItemPriceDto {
  @IsNumber()
  @Min(0)
  unitPrice: number;
}
