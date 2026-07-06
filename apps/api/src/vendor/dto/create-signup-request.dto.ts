import { IsEmail, IsString } from 'class-validator';

export class CreateSignupRequestDto {
  @IsString()
  mobile: string;

  @IsEmail()
  email: string;
}
