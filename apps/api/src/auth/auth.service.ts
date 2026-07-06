import { Injectable, UnauthorizedException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcrypt';
import { Repository } from 'typeorm';
import { SuperAdmin } from './entities/super-admin.entity';

export type Role = 'super_admin' | 'resident' | 'vendor' | 'distributor';

export interface JwtPayload {
  sub: string;
  username: string;
  role: Role;
}

@Injectable()
export class AuthService {
  constructor(
    @InjectRepository(SuperAdmin)
    private readonly superAdminRepository: Repository<SuperAdmin>,
    private readonly jwtService: JwtService,
  ) {}

  async loginSuperAdmin(username: string, password: string) {
    const superAdmin = await this.superAdminRepository.findOne({
      where: { username },
    });
    if (!superAdmin) {
      throw new UnauthorizedException('Invalid credentials');
    }

    const passwordMatches = await bcrypt.compare(
      password,
      superAdmin.passwordHash,
    );
    if (!passwordMatches) {
      throw new UnauthorizedException('Invalid credentials');
    }

    const payload: JwtPayload = {
      sub: superAdmin.id,
      username: superAdmin.username,
      role: 'super_admin',
    };

    return {
      accessToken: await this.jwtService.signAsync(payload),
      user: {
        id: superAdmin.id,
        username: superAdmin.username,
        role: payload.role,
      },
    };
  }
}
