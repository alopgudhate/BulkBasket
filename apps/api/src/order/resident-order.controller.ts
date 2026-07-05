import { Body, Controller, Get, Post, Put, UseGuards } from '@nestjs/common';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { Roles } from '../auth/decorators/roles.decorator';
import type { JwtPayload } from '../auth/auth.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { UpsertLineItemDto } from './dto/upsert-line-item.dto';
import { ResidentOrderService } from './resident-order.service';

@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('resident')
@Controller('resident-orders')
export class ResidentOrderController {
  constructor(private readonly residentOrderService: ResidentOrderService) {}

  @Get('current')
  getCurrent(@CurrentUser() user: JwtPayload) {
    return this.residentOrderService.getOrCreateCurrentOrder(user.sub);
  }

  @Put('current/items')
  upsertItem(@CurrentUser() user: JwtPayload, @Body() dto: UpsertLineItemDto) {
    return this.residentOrderService.upsertLineItem(user.sub, dto);
  }

  @Post('current/submit')
  submit(@CurrentUser() user: JwtPayload) {
    return this.residentOrderService.submit(user.sub);
  }

  @Get()
  findMyOrders(@CurrentUser() user: JwtPayload) {
    return this.residentOrderService.findMyOrders(user.sub);
  }
}
