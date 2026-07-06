import { Module } from '@nestjs/common';
import { BidModule } from '../bid/bid.module';
import { DistributorModule } from '../distributor/distributor.module';
import { NotificationModule } from '../notification/notification.module';
import { OrderModule } from '../order/order.module';
import { PackingController } from './packing.controller';
import { PackingService } from './packing.service';

@Module({
  imports: [BidModule, OrderModule, DistributorModule, NotificationModule],
  controllers: [PackingController],
  providers: [PackingService],
})
export class PackingModule {}
