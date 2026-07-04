import { IsInt, IsOptional, IsString, Max, Min } from 'class-validator';
import { SocietyStatus } from '../entities/society.entity';

export class CreateSocietyDto {
  @IsString()
  name: string;

  @IsString()
  address: string;

  @IsString()
  pincode: string;

  @IsInt()
  @Min(1)
  @Max(31)
  cutoffDayOfMonth: number;

  @IsOptional()
  status?: SocietyStatus;
}
