import { Body, Controller, Get, Param, Post, UseGuards } from '@nestjs/common';
import type { JwtPayload } from '../auth/auth.service';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { Roles } from '../auth/decorators/roles.decorator';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { AwardBidDto } from './dto/award-bid.dto';
import { BidAwardService } from './bid-award.service';

@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('super_admin')
@Controller()
export class BidAwardController {
  constructor(private readonly bidAwardService: BidAwardService) {}

  @Get('order-cycles/:id/bids')
  getRankedBids(@Param('id') id: string) {
    return this.bidAwardService.getRankedBids(id);
  }

  @Post('order-cycles/:id/award')
  award(
    @CurrentUser() user: JwtPayload,
    @Param('id') id: string,
    @Body() dto: AwardBidDto,
  ) {
    return this.bidAwardService.award(id, dto.vendorId, {
      awardedBy: user.sub,
      overrideReason: dto.overrideReason,
    });
  }

  @Get('activity')
  getActivity() {
    return this.bidAwardService.findRecentActivity();
  }
}
