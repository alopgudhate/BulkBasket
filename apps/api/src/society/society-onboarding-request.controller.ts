import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Post,
  UseGuards,
} from '@nestjs/common';
import { Roles } from '../auth/decorators/roles.decorator';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { ApproveSocietyOnboardingRequestDto } from './dto/approve-society-onboarding-request.dto';
import { CreateSocietyOnboardingRequestDto } from './dto/create-society-onboarding-request.dto';
import { SocietyOnboardingRequestService } from './society-onboarding-request.service';

@Controller('society-onboarding-requests')
export class SocietyOnboardingRequestController {
  constructor(
    private readonly requestService: SocietyOnboardingRequestService,
  ) {}

  // Public — a prospective resident has no account yet when submitting this.
  @Post()
  @HttpCode(HttpStatus.CREATED)
  create(@Body() dto: CreateSocietyOnboardingRequestDto) {
    return this.requestService.create(dto);
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('super_admin')
  @Get()
  findAll() {
    return this.requestService.findAll();
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('super_admin')
  @Post(':id/approve')
  approve(
    @Param('id') id: string,
    @Body() dto: ApproveSocietyOnboardingRequestDto,
  ) {
    return this.requestService.approve(id, dto);
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('super_admin')
  @Post(':id/reject')
  reject(@Param('id') id: string) {
    return this.requestService.reject(id);
  }
}
