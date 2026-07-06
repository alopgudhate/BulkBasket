import { IsEmail, IsString } from 'class-validator';

export class CreateVendorDto {
  @IsString()
  name: string;

  @IsString()
  mobile: string;

  @IsEmail()
  email: string;

  @IsString()
  pincode: string;
}
