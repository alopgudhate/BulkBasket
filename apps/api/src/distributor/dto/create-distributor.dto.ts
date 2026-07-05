import { IsString, MinLength } from 'class-validator';

export class CreateDistributorDto {
  @IsString()
  name: string;

  @IsString()
  mobile: string;

  @IsString()
  @MinLength(6)
  password: string;
}
