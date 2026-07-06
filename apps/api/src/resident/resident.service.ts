import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import {
  NotificationChannel,
  NotificationUserType,
} from '../notification/entities/notification.entity';
import { NotificationsService } from '../notification/notification.service';
import { Flat } from './entities/flat.entity';
import { FlatMappingStatus, Resident } from './entities/resident.entity';

@Injectable()
export class ResidentService {
  constructor(
    @InjectRepository(Resident)
    private readonly residentRepository: Repository<Resident>,
    @InjectRepository(Flat)
    private readonly flatRepository: Repository<Flat>,
    private readonly notificationsService: NotificationsService,
  ) {}

  findAll(flatMappingStatus?: FlatMappingStatus): Promise<Resident[]> {
    return this.residentRepository.find({
      where: flatMappingStatus ? { flatMappingStatus } : {},
      relations: { flat: { society: true } },
      order: { createdAt: 'DESC' },
    });
  }

  private async findOne(id: string): Promise<Resident> {
    const resident = await this.residentRepository.findOne({
      where: { id },
      relations: { flat: true },
    });
    if (!resident) {
      throw new NotFoundException(`Resident ${id} not found`);
    }
    return resident;
  }

  async approveFlatMapping(id: string): Promise<Resident> {
    const resident = await this.findOne(id);
    resident.flatMappingStatus = FlatMappingStatus.APPROVED;
    await this.residentRepository.save(resident);

    await this.notificationsService.notify({
      userId: resident.id,
      userType: NotificationUserType.RESIDENT,
      eventType: 'flat_mapping_approved',
      channels: [NotificationChannel.EMAIL, NotificationChannel.IN_APP],
      subject: 'Your flat has been approved',
      body: `Hi ${resident.name}, your flat mapping has been approved by the society admin. You can now place your monthly order.`,
      emailAddress: resident.email,
      relatedEntityType: 'Resident',
      relatedEntityId: resident.id,
    });

    return resident;
  }

  async rejectFlatMapping(id: string): Promise<void> {
    const resident = await this.findOne(id);
    const flatId = resident.flatId;
    await this.residentRepository.remove(resident);

    const remainingResidents = await this.residentRepository.count({
      where: { flatId },
    });
    if (remainingResidents === 0) {
      await this.flatRepository.delete({ id: flatId });
    }
  }

  async updatePushToken(residentId: string, pushToken: string): Promise<void> {
    await this.residentRepository.update({ id: residentId }, { pushToken });
  }
}
