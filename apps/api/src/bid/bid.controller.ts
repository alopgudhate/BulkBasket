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
import { VendorService } from '../vendor/vendor.service';
import { BidService } from './bid.service';
import { UpdateBidItemPriceDto } from './dto/update-bid-item-price.dto';

@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('vendor')
@Controller()
export class BidController {
  constructor(
    private readonly bidService: BidService,
    private readonly vendorService: VendorService,
  ) {}

  @Get('order-cycles/open-for-bidding')
  async listOpenForBidding(@CurrentUser() user: JwtPayload) {
    const vendor = await this.vendorService.findOne(user.sub);
    return this.bidService.listOpenForBiddingWithMyStatus(
      vendor.id,
      vendor.pincode,
    );
  }

  @Get('bids/current')
  getCurrent(
    @CurrentUser() user: JwtPayload,
    @Query('orderCycleId') orderCycleId: string,
  ) {
    return this.bidService.getOrCreateCurrentBid(user.sub, orderCycleId);
  }

  @Put('bids/current/items/:itemVariantId')
  upsertItemPrice(
    @CurrentUser() user: JwtPayload,
    @Query('orderCycleId') orderCycleId: string,
    @Param('itemVariantId') itemVariantId: string,
    @Body() dto: UpdateBidItemPriceDto,
  ) {
    return this.bidService.upsertLineItemPrice(
      user.sub,
      orderCycleId,
      itemVariantId,
      dto.unitPrice,
    );
  }

  @Post('bids/current/submit')
  submit(
    @CurrentUser() user: JwtPayload,
    @Query('orderCycleId') orderCycleId: string,
  ) {
    return this.bidService.submit(user.sub, orderCycleId);
  }

  @Get('bids')
  findMyClosedBids(@CurrentUser() user: JwtPayload) {
    return this.bidService.findMyClosedBids(user.sub);
  }
}
