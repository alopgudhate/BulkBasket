import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  Put,
  UseGuards,
} from '@nestjs/common';
import type { JwtPayload } from '../auth/auth.service';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { Roles } from '../auth/decorators/roles.decorator';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { CreateVendorDto } from './dto/create-vendor.dto';
import { UpdatePushTokenDto } from './dto/update-push-token.dto';
import { UpdateVendorDto } from './dto/update-vendor.dto';
import { VendorService } from './vendor.service';

@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('super_admin')
@Controller('vendors')
export class VendorController {
  constructor(private readonly vendorService: VendorService) {}

  @Post()
  create(@Body() dto: CreateVendorDto) {
    return this.vendorService.create(dto);
  }

  @Get()
  findAll() {
    return this.vendorService.findAll();
  }

  // Overrides the class-level super_admin requirement — this is a vendor
  // self-service action, not an admin one. Declared before ':id' so Nest
  // doesn't match 'me' as an :id param.
  @Roles('vendor')
  @Get('me')
  findMe(@CurrentUser() user: JwtPayload) {
    return this.vendorService.findOne(user.sub);
  }

  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.vendorService.findOne(id);
  }

  @Patch(':id')
  update(@Param('id') id: string, @Body() dto: UpdateVendorDto) {
    return this.vendorService.update(id, dto);
  }

  @Delete(':id')
  remove(@Param('id') id: string) {
    return this.vendorService.remove(id);
  }

  // Overrides the class-level super_admin requirement — this is a vendor
  // self-service action, not an admin one.
  @Roles('vendor')
  @Put('me/push-token')
  updateMyPushToken(
    @CurrentUser() user: JwtPayload,
    @Body() dto: UpdatePushTokenDto,
  ) {
    return this.vendorService.updatePushToken(user.sub, dto.pushToken);
  }
}
