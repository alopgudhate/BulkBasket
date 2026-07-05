import { IsEmail, IsString } from 'class-validator';

export class CreateSocietyOnboardingRequestDto {
  @IsString()
  pincode: string;

  @IsString()
  societyName: string;

  @IsString()
  societyAddress: string;

  @IsString()
  requesterName: string;

  @IsString()
  requesterMobile: string;

  @IsEmail()
  requesterEmail: string;
}
