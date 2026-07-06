import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { NotificationModule } from '../notification/notification.module';
import { OrderModule } from '../order/order.module';
import { RealtimeModule } from '../realtime/realtime.module';
import { VendorModule } from '../vendor/vendor.module';
import { BidLineItem } from './entities/bid-line-item.entity';
import { BidAward } from './entities/bid-award.entity';
import { Bid } from './entities/bid.entity';
import { BidAwardController } from './bid-award.controller';
import { BidAwardService } from './bid-award.service';
import { BidDeadlineService } from './bid-deadline.service';
import { BidController } from './bid.controller';
import { BidService } from './bid.service';

@Module({
  imports: [
    TypeOrmModule.forFeature([Bid, BidLineItem, BidAward]),
    OrderModule,
    VendorModule,
    NotificationModule,
    RealtimeModule,
  ],
  controllers: [BidController, BidAwardController],
  providers: [BidService, BidAwardService, BidDeadlineService],
  exports: [BidAwardService],
})
export class BidModule {}
