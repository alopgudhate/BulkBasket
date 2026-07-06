import {
  Body,
  Controller,
  Get,
  Param,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import { Roles } from '../auth/decorators/roles.decorator';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { OpenOrderCycleDto } from './dto/open-order-cycle.dto';
import { OrderCycleService } from './order-cycle.service';

@UseGuards(JwtAuthGuard)
@Controller('order-cycles')
export class OrderCycleController {
  constructor(private readonly orderCycleService: OrderCycleService) {}

  @UseGuards(RolesGuard)
  @Roles('super_admin')
  @Post()
  open(@Body() dto: OpenOrderCycleDto) {
    return this.orderCycleService.open(dto);
  }

  @UseGuards(RolesGuard)
  @Roles('super_admin')
  @Get()
  findAllForSociety(@Query('societyId') societyId: string) {
    return this.orderCycleService.findAllForSociety(societyId);
  }

  // Any authenticated role — residents need this to know the active cycle/cutoff.
  @Get('open')
  findOpenForSociety(@Query('societyId') societyId: string) {
    return this.orderCycleService.findOpenForSociety(societyId);
  }

  @UseGuards(RolesGuard)
  @Roles('super_admin')
  @Get(':id/consolidated-demand')
  getConsolidatedDemand(@Param('id') id: string) {
    return this.orderCycleService.getConsolidatedDemand(id);
  }
}
