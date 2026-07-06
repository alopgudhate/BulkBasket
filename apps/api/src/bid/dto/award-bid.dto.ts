import { IsOptional, IsString } from 'class-validator';

export class AwardBidDto {
  @IsString()
  vendorId: string;

  @IsOptional()
  @IsString()
  overrideReason?: string;
}
