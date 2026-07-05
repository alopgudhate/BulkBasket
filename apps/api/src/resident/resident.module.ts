import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AuthModule } from '../auth/auth.module';
import { NotificationModule } from '../notification/notification.module';
import { Society } from '../society/entities/society.entity';
import { Flat } from './entities/flat.entity';
import { Resident } from './entities/resident.entity';
import { ResidentAuthController } from './resident-auth.controller';
import { ResidentAuthService } from './resident-auth.service';
import { ResidentController } from './resident.controller';
import { ResidentService } from './resident.service';

@Module({
  imports: [
    TypeOrmModule.forFeature([Flat, Resident, Society]),
    AuthModule,
    NotificationModule,
  ],
  controllers: [ResidentAuthController, ResidentController],
  providers: [ResidentAuthService, ResidentService],
})
export class ResidentModule {}
