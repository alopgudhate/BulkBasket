import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { CreateVendorDto } from './dto/create-vendor.dto';
import { UpdateVendorDto } from './dto/update-vendor.dto';
import { Vendor, VendorStatus } from './entities/vendor.entity';

@Injectable()
export class VendorService {
  constructor(
    @InjectRepository(Vendor)
    private readonly vendorRepository: Repository<Vendor>,
  ) {}

  create(dto: CreateVendorDto): Promise<Vendor> {
    return this.vendorRepository.save(this.vendorRepository.create(dto));
  }

  findAll(): Promise<Vendor[]> {
    return this.vendorRepository.find({ order: { createdAt: 'DESC' } });
  }

  findActiveByPincode(pincode: string): Promise<Vendor[]> {
    return this.vendorRepository.find({
      where: { pincode, status: VendorStatus.ACTIVE },
    });
  }

  async findOne(id: string): Promise<Vendor> {
    const vendor = await this.vendorRepository.findOne({ where: { id } });
    if (!vendor) {
      throw new NotFoundException(`Vendor ${id} not found`);
    }
    return vendor;
  }

  async update(id: string, dto: UpdateVendorDto): Promise<Vendor> {
    const vendor = await this.findOne(id);
    Object.assign(vendor, dto);
    return this.vendorRepository.save(vendor);
  }

  async remove(id: string): Promise<void> {
    const vendor = await this.findOne(id);
    await this.vendorRepository.remove(vendor);
  }

  async updatePushToken(vendorId: string, pushToken: string): Promise<void> {
    await this.vendorRepository.update({ id: vendorId }, { pushToken });
  }
}
