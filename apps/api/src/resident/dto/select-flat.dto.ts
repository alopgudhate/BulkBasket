import { IsString, IsUUID } from 'class-validator';

export class SelectFlatDto {
  @IsUUID()
  societyId: string;

  @IsString()
  flatNumber: string;
}
