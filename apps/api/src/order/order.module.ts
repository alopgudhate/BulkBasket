import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { NotificationModule } from '../notification/notification.module';
import { Resident } from '../resident/entities/resident.entity';
import { Society } from '../society/entities/society.entity';
import { Vendor } from '../vendor/entities/vendor.entity';
import { OrderCycle } from './entities/order-cycle.entity';
import { ResidentOrderLineItem } from './entities/resident-order-line-item.entity';
import { ResidentOrder } from './entities/resident-order.entity';
import { OrderCycleCutoffService } from './order-cycle-cutoff.service';
import { OrderCycleController } from './order-cycle.controller';
import { OrderCycleService } from './order-cycle.service';
import { ResidentOrderController } from './resident-order.controller';
import { ResidentOrderService } from './resident-order.service';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      OrderCycle,
      Society,
      ResidentOrder,
      ResidentOrderLineItem,
      Resident,
      Vendor,
    ]),
    NotificationModule,
  ],
  controllers: [OrderCycleController, ResidentOrderController],
  providers: [OrderCycleService, ResidentOrderService, OrderCycleCutoffService],
  exports: [OrderCycleService],
})
export class OrderModule {}
