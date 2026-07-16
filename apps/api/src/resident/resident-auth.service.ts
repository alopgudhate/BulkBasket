import {
  BadRequestException,
  Injectable,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcrypt';
import { Repository } from 'typeorm';
import type { JwtPayload } from '../auth/auth.service';
import { Society } from '../society/entities/society.entity';
import { LoginResidentDto } from './dto/login-resident.dto';
import { SignupResidentDto } from './dto/signup-resident.dto';
import { Flat } from './entities/flat.entity';
import { Resident } from './entities/resident.entity';

@Injectable()
export class ResidentAuthService {
  constructor(
    @InjectRepository(Resident)
    private readonly residentRepository: Repository<Resident>,
    @InjectRepository(Flat)
    private readonly flatRepository: Repository<Flat>,
    @InjectRepository(Society)
    private readonly societyRepository: Repository<Society>,
    private readonly jwtService: JwtService,
  ) {}

  async signup(dto: SignupResidentDto) {
    const society = await this.societyRepository.findOne({
      where: { id: dto.societyId },
    });
    if (!society) {
      throw new NotFoundException(`Society ${dto.societyId} not found`);
    }

    const existingMobile = await this.residentRepository.findOne({
      where: { mobile: dto.mobile },
    });
    if (existingMobile) {
      throw new BadRequestException(
        'An account with this mobile number already exists',
      );
    }

    let flat = await this.flatRepository.findOne({
      where: { societyId: dto.societyId, flatNumber: dto.flatNumber },
    });

    if (flat) {
      const existingResident = await this.residentRepository.findOne({
        where: { flatId: flat.id },
      });
      if (existingResident) {
        throw new BadRequestException(
          `Flat ${dto.flatNumber} in this society is already registered to another resident`,
        );
      }
    } else {
      flat = await this.flatRepository.save(
        this.flatRepository.create({
          societyId: dto.societyId,
          flatNumber: dto.flatNumber,
        }),
      );
    }

    const passwordHash = await bcrypt.hash(dto.password, 10);
    const resident = await this.residentRepository.save(
      this.residentRepository.create({
        flatId: flat.id,
        name: dto.name,
        mobile: dto.mobile,
        email: dto.email,
        passwordHash,
      }),
    );

    return this.issueToken(resident);
  }

  async login(dto: LoginResidentDto) {
    const resident = await this.residentRepository.findOne({
      where: { mobile: dto.mobile },
      select: {
        id: true,
        mobile: true,
        passwordHash: true,
        flatMappingStatus: true,
      },
    });
    if (!resident) {
      throw new UnauthorizedException('Invalid credentials');
    }

    const passwordMatches = await bcrypt.compare(
      dto.password,
      resident.passwordHash,
    );
    if (!passwordMatches) {
      throw new UnauthorizedException('Invalid credentials');
    }

    return this.issueToken(resident);
  }

  private async issueToken(resident: Resident) {
    const payload: JwtPayload = {
      sub: resident.id,
      username: resident.mobile,
      role: 'resident',
    };

    return {
      accessToken: await this.jwtService.signAsync(payload),
      user: {
        id: resident.id,
        username: resident.mobile,
        role: payload.role,
      },
      flatMappingStatus: resident.flatMappingStatus,
    };
  }
}
