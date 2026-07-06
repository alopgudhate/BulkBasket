import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { ScheduleModule } from '@nestjs/schedule';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AppController } from './app.controller';
import { AuthModule } from './auth/auth.module';
import { BidModule } from './bid/bid.module';
import { CatalogModule } from './catalog/catalog.module';
import { envValidationSchema } from './config/env.validation';
import { dataSourceOptions } from './database/data-source';
import { DistributorModule } from './distributor/distributor.module';
import { NotificationModule } from './notification/notification.module';
import { OrderModule } from './order/order.module';
import { PackingModule } from './packing/packing.module';
import { RealtimeModule } from './realtime/realtime.module';
import { ResidentModule } from './resident/resident.module';
import { SocietyModule } from './society/society.module';
import { VendorModule } from './vendor/vendor.module';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      validationSchema: envValidationSchema,
    }),
    TypeOrmModule.forRootAsync({
      inject: [ConfigService],
      useFactory: () => dataSourceOptions,
    }),
    ScheduleModule.forRoot(),
    AuthModule,
    SocietyModule,
    CatalogModule,
    DistributorModule,
    VendorModule,
    NotificationModule,
    RealtimeModule,
    ResidentModule,
    OrderModule,
    BidModule,
    PackingModule,
  ],
  controllers: [AppController],
})
export class AppModule {}
