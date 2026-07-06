import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { ApproveSignupRequestDto } from './dto/approve-signup-request.dto';
import { CreateSignupRequestDto } from './dto/create-signup-request.dto';
import {
  VendorSignupRequest,
  VendorSignupRequestStatus,
} from './entities/vendor-signup-request.entity';
import { Vendor } from './entities/vendor.entity';

@Injectable()
export class VendorSignupRequestService {
  constructor(
    @InjectRepository(VendorSignupRequest)
    private readonly requestRepository: Repository<VendorSignupRequest>,
    @InjectRepository(Vendor)
    private readonly vendorRepository: Repository<Vendor>,
  ) {}

  create(dto: CreateSignupRequestDto): Promise<VendorSignupRequest> {
    return this.requestRepository.save(this.requestRepository.create(dto));
  }

  findAll(): Promise<VendorSignupRequest[]> {
    return this.requestRepository.find({ order: { requestedAt: 'DESC' } });
  }

  private async findPending(id: string): Promise<VendorSignupRequest> {
    const request = await this.requestRepository.findOne({ where: { id } });
    if (!request) {
      throw new NotFoundException(`VendorSignupRequest ${id} not found`);
    }
    if (request.status !== VendorSignupRequestStatus.PENDING) {
      throw new BadRequestException(
        `Request ${id} has already been ${request.status}`,
      );
    }
    return request;
  }

  async approve(id: string, dto: ApproveSignupRequestDto): Promise<Vendor> {
    const request = await this.findPending(id);
    const vendor = await this.vendorRepository.save(
      this.vendorRepository.create({
        name: dto.name,
        mobile: request.mobile,
        email: request.email,
        pincode: dto.pincode,
      }),
    );
    request.status = VendorSignupRequestStatus.APPROVED;
    await this.requestRepository.save(request);
    return vendor;
  }

  async reject(id: string): Promise<VendorSignupRequest> {
    const request = await this.findPending(id);
    request.status = VendorSignupRequestStatus.REJECTED;
    return this.requestRepository.save(request);
  }
}
