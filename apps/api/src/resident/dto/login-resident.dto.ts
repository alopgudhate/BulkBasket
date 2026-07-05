import { IsString } from 'class-validator';

export class LoginResidentDto {
  @IsString()
  mobile: string;

  @IsString()
  password: string;
}
