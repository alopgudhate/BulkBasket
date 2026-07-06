import { IsUUID } from 'class-validator';

export class OpenOrderCycleDto {
  @IsUUID()
  societyId: string;
}
