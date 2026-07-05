import { Body, Controller, HttpCode, HttpStatus, Post } from '@nestjs/common';
import { LoginResidentDto } from './dto/login-resident.dto';
import { SignupResidentDto } from './dto/signup-resident.dto';
import { ResidentAuthService } from './resident-auth.service';

@Controller('auth/resident')
export class ResidentAuthController {
  constructor(private readonly residentAuthService: ResidentAuthService) {}

  @Post('signup')
  @HttpCode(HttpStatus.CREATED)
  signup(@Body() dto: SignupResidentDto) {
    return this.residentAuthService.signup(dto);
  }

  @Post('login')
  @HttpCode(HttpStatus.OK)
  login(@Body() dto: LoginResidentDto) {
    return this.residentAuthService.login(dto);
  }
}
