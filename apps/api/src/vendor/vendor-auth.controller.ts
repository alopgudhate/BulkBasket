import { Body, Controller, HttpCode, HttpStatus, Post } from '@nestjs/common';
import { RequestOtpDto } from './dto/request-otp.dto';
import { VerifyOtpDto } from './dto/verify-otp.dto';
import { VendorAuthService } from './vendor-auth.service';

@Controller('auth/vendor')
export class VendorAuthController {
  constructor(private readonly vendorAuthService: VendorAuthService) {}

  @HttpCode(HttpStatus.OK)
  @Post('request-otp')
  requestOtp(@Body() dto: RequestOtpDto) {
    return this.vendorAuthService.requestOtp(dto);
  }

  @HttpCode(HttpStatus.OK)
  @Post('verify-otp')
  verifyOtp(@Body() dto: VerifyOtpDto) {
    return this.vendorAuthService.verifyOtp(dto);
  }
}
