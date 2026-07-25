import {
  Body,
  Controller,
  Get,
  Param,
  Post,
  Put,
  Query,
  UseGuards,
} from '@nestjs/common';
import type { JwtPayload } from '../auth/auth.service';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { Roles } from '../auth/decorators/roles.decorator';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { SelectFlatDto } from './dto/select-flat.dto';
import { UpdatePushTokenDto } from './dto/update-push-token.dto';
import { FlatMappingStatus } from './entities/resident.entity';
import { ResidentService } from './resident.service';

@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('super_admin')
@Controller('residents')
export class ResidentController {
  constructor(private readonly residentService: ResidentService) {}

  @Get()
  findAll(@Query('flatMappingStatus') flatMappingStatus?: FlatMappingStatus) {
    return this.residentService.findAll(flatMappingStatus);
  }

  @Post(':id/approve-flat-mapping')
  approveFlatMapping(@Param('id') id: string) {
    return this.residentService.approveFlatMapping(id);
  }

  @Post(':id/reject-flat-mapping')
  rejectFlatMapping(@Param('id') id: string) {
    return this.residentService.rejectFlatMapping(id);
  }

  @Post(':id/unmap-flat')
  unmapFlat(@Param('id') id: string) {
    return this.residentService.unmapFlat(id);
  }

  // Overrides the class-level super_admin requirement — this is a resident
  // self-service action, not an admin one.
  @Roles('resident')
  @Put('me/push-token')
  updateMyPushToken(
    @CurrentUser() user: JwtPayload,
    @Body() dto: UpdatePushTokenDto,
  ) {
    return this.residentService.updatePushToken(user.sub, dto.pushToken);
  }

  // Overrides the class-level super_admin requirement — this is a resident
  // self-service action, not an admin one.
  @Roles('resident')
  @Put('me/select-flat')
  selectMyFlat(
    @CurrentUser() user: JwtPayload,
    @Body() dto: SelectFlatDto,
  ) {
    return this.residentService.selectFlat(user.sub, dto);
  }
}
