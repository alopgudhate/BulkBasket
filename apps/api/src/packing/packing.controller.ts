import {
  Body,
  Controller,
  Get,
  Param,
  Put,
  UseGuards,
} from '@nestjs/common';
import type { JwtPayload } from '../auth/auth.service';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { Roles } from '../auth/decorators/roles.decorator';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { SetPackedDto } from './dto/set-packed.dto';
import { PackingService } from './packing.service';

@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('vendor')
@Controller('packing')
export class PackingController {
  constructor(private readonly packingService: PackingService) {}

  @Get('cycles')
  listMyCycles(@CurrentUser() user: JwtPayload) {
    return this.packingService.listMyPackingCycles(user.sub);
  }

  @Get('cycles/:orderCycleId')
  getPackingList(
    @CurrentUser() user: JwtPayload,
    @Param('orderCycleId') orderCycleId: string,
  ) {
    return this.packingService.getPackingList(user.sub, orderCycleId);
  }

  @Put('cycles/:orderCycleId/orders/:residentOrderId/items/:lineItemId')
  setItemPacked(
    @CurrentUser() user: JwtPayload,
    @Param('orderCycleId') orderCycleId: string,
    @Param('residentOrderId') residentOrderId: string,
    @Param('lineItemId') lineItemId: string,
    @Body() dto: SetPackedDto,
  ) {
    return this.packingService.setItemPacked(
      user.sub,
      orderCycleId,
      residentOrderId,
      lineItemId,
      dto.packed,
    );
  }
}
