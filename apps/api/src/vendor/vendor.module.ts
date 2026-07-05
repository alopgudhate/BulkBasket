import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { VendorSignupRequest } from './entities/vendor-signup-request.entity';
import { Vendor } from './entities/vendor.entity';
import { VendorController } from './vendor.controller';
import { VendorService } from './vendor.service';
import { VendorSignupRequestController } from './vendor-signup-request.controller';
import { VendorSignupRequestService } from './vendor-signup-request.service';

@Module({
  imports: [TypeOrmModule.forFeature([Vendor, VendorSignupRequest])],
  controllers: [VendorController, VendorSignupRequestController],
  providers: [VendorService, VendorSignupRequestService],
})
export class VendorModule {}
