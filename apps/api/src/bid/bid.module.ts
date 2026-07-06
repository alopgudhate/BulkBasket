import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { NotificationModule } from '../notification/notification.module';
import { OrderModule } from '../order/order.module';
import { RealtimeModule } from '../realtime/realtime.module';
import { VendorModule } from '../vendor/vendor.module';
import { BidLineItem } from './entities/bid-line-item.entity';
import { Bid } from './entities/bid.entity';
import { BidDeadlineService } from './bid-deadline.service';
import { BidController } from './bid.controller';
import { BidService } from './bid.service';

@Module({
  imports: [
    TypeOrmModule.forFeature([Bid, BidLineItem]),
    OrderModule,
    VendorModule,
    NotificationModule,
    RealtimeModule,
  ],
  controllers: [BidController],
  providers: [BidService, BidDeadlineService],
})
export class BidModule {}
