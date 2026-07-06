import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AuthModule } from '../auth/auth.module';
import { VendorSignupRequest } from './entities/vendor-signup-request.entity';
import { Vendor } from './entities/vendor.entity';
import { VendorAuthController } from './vendor-auth.controller';
import { VendorAuthService } from './vendor-auth.service';
import { VendorController } from './vendor.controller';
import { VendorService } from './vendor.service';
import { VendorSignupRequestController } from './vendor-signup-request.controller';
import { VendorSignupRequestService } from './vendor-signup-request.service';

@Module({
  imports: [TypeOrmModule.forFeature([Vendor, VendorSignupRequest]), AuthModule],
  controllers: [
    VendorController,
    VendorSignupRequestController,
    VendorAuthController,
  ],
  providers: [VendorService, VendorSignupRequestService, VendorAuthService],
  exports: [VendorService],
})
export class VendorModule {}
