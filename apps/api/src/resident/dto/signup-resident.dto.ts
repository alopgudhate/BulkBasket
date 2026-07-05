import { IsEmail, IsString, IsUUID, MinLength } from 'class-validator';

export class SignupResidentDto {
  @IsUUID()
  societyId: string;

  @IsString()
  flatNumber: string;

  @IsString()
  name: string;

  @IsString()
  mobile: string;

  @IsEmail()
  email: string;

  @IsString()
  @MinLength(6)
  password: string;
}
