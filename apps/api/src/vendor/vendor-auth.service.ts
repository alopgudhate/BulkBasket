import {
  BadRequestException,
  Injectable,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { JwtService } from '@nestjs/jwt';
import { Repository } from 'typeorm';
import type { JwtPayload } from '../auth/auth.service';
import { RequestOtpDto } from './dto/request-otp.dto';
import { VerifyOtpDto } from './dto/verify-otp.dto';
import { Vendor, VendorStatus } from './entities/vendor.entity';

const OTP_TTL_MS = 5 * 60 * 1000;

@Injectable()
export class VendorAuthService {
  constructor(
    @InjectRepository(Vendor)
    private readonly vendorRepository: Repository<Vendor>,
    private readonly jwtService: JwtService,
  ) {}

  async requestOtp(dto: RequestOtpDto): Promise<{ otpForDev: string }> {
    const vendor = await this.vendorRepository.findOne({
      where: { mobile: dto.mobile },
    });
    if (!vendor || vendor.status !== VendorStatus.ACTIVE) {
      throw new NotFoundException(
        'No active vendor account found for this mobile number',
      );
    }

    const otpCode = String(Math.floor(100000 + Math.random() * 900000));
    vendor.otpCode = otpCode;
    vendor.otpExpiresAt = new Date(Date.now() + OTP_TTL_MS);
    await this.vendorRepository.save(vendor);

    // Dev-only stand-in for a real Msg91 SMS send — same placeholder
    // treatment Ethereal got for email before a real provider exists.
    // eslint-disable-next-line no-console
    console.log(`[VendorAuthService] OTP for ${dto.mobile}: ${otpCode}`);

    return { otpForDev: otpCode };
  }

  async verifyOtp(dto: VerifyOtpDto) {
    const vendor = await this.vendorRepository.findOne({
      where: { mobile: dto.mobile },
      select: {
        id: true,
        mobile: true,
        otpCode: true,
        otpExpiresAt: true,
      },
    });
    if (!vendor || !vendor.otpCode || !vendor.otpExpiresAt) {
      throw new UnauthorizedException('Invalid or expired OTP');
    }
    if (vendor.otpExpiresAt.getTime() < Date.now()) {
      throw new UnauthorizedException('Invalid or expired OTP');
    }
    if (vendor.otpCode !== dto.otp) {
      throw new BadRequestException('Incorrect OTP');
    }

    vendor.otpCode = null;
    vendor.otpExpiresAt = null;
    await this.vendorRepository.save(vendor);

    return this.issueToken(vendor);
  }

  private async issueToken(vendor: Vendor) {
    const payload: JwtPayload = {
      sub: vendor.id,
      username: vendor.mobile,
      role: 'vendor',
    };

    return {
      accessToken: await this.jwtService.signAsync(payload),
      user: {
        id: vendor.id,
        username: vendor.mobile,
        role: payload.role,
      },
    };
  }
}
