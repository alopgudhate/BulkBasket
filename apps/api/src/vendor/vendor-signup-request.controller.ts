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
import { ApproveSignupRequestDto } from './dto/approve-signup-request.dto';
import { CreateSignupRequestDto } from './dto/create-signup-request.dto';
import { VendorSignupRequestService } from './vendor-signup-request.service';

@Controller('vendor-signup-requests')
export class VendorSignupRequestController {
  constructor(private readonly requestService: VendorSignupRequestService) {}

  // Public — a prospective vendor has no account yet when submitting this.
  @Post()
  @HttpCode(HttpStatus.CREATED)
  create(@Body() dto: CreateSignupRequestDto) {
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
  approve(@Param('id') id: string, @Body() dto: ApproveSignupRequestDto) {
    return this.requestService.approve(id, dto);
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('super_admin')
  @Post(':id/reject')
  reject(@Param('id') id: string) {
    return this.requestService.reject(id);
  }
}
