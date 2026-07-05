import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Society } from '../society/entities/society.entity';
import { OrderCycle } from './entities/order-cycle.entity';
import { OrderCycleController } from './order-cycle.controller';
import { OrderCycleService } from './order-cycle.service';

@Module({
  imports: [TypeOrmModule.forFeature([OrderCycle, Society])],
  controllers: [OrderCycleController],
  providers: [OrderCycleService],
  exports: [OrderCycleService],
})
export class OrderModule {}
