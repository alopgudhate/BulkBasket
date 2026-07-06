import { IsString } from 'class-validator';

export class ApproveSignupRequestDto {
  @IsString()
  name: string;

  @IsString()
  pincode: string;
}
