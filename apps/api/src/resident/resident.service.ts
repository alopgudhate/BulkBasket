import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { IsNull, Not, Repository } from 'typeorm';
import {
  NotificationChannel,
  NotificationUserType,
} from '../notification/entities/notification.entity';
import { NotificationsService } from '../notification/notification.service';
import { SelectFlatDto } from './dto/select-flat.dto';
import { Flat } from './entities/flat.entity';
import { FlatMappingStatus, Resident } from './entities/resident.entity';

export interface DuplicateFlatWarning {
  flatNumber: string;
  residentName: string;
  status: FlatMappingStatus;
}

@Injectable()
export class ResidentService {
  constructor(
    @InjectRepository(Resident)
    private readonly residentRepository: Repository<Resident>,
    @InjectRepository(Flat)
    private readonly flatRepository: Repository<Flat>,
    private readonly notificationsService: NotificationsService,
  ) {}

  async findAll(
    flatMappingStatus?: FlatMappingStatus,
  ): Promise<(Resident & { duplicateFlatWarning?: DuplicateFlatWarning[] })[]> {
    const residents = await this.residentRepository.find({
      where: flatMappingStatus ? { flatMappingStatus } : {},
      relations: { flat: { society: true } },
      order: { createdAt: 'DESC' },
    });

    // Cross-check for near-duplicate flat numbers within the same society
    // (e.g. "A-101" vs "A101") — the DB's exact-match unique constraint on
    // (societyId, flatNumber) can't catch these.
    type MappedResident = Resident & { flatId: string; flat: Flat };
    const allMapped = (await this.residentRepository.find({
      where: { flatId: Not(IsNull()) },
      relations: { flat: true },
    })) as MappedResident[];
    const bySociety = new Map<string, MappedResident[]>();
    for (const r of allMapped) {
      const list = bySociety.get(r.flat.societyId) ?? [];
      list.push(r);
      bySociety.set(r.flat.societyId, list);
    }

    return residents.map((resident) => {
      if (!resident.flat) {
        return resident;
      }
      const peers = bySociety.get(resident.flat.societyId) ?? [];
      const normalized = normalizeFlatNumber(resident.flat.flatNumber);
      const conflicts = peers.filter(
        (peer) =>
          peer.flatId !== resident.flatId &&
          normalizeFlatNumber(peer.flat.flatNumber) === normalized,
      );
      if (conflicts.length === 0) {
        return resident;
      }
      return {
        ...resident,
        duplicateFlatWarning: conflicts.map((c) => ({
          flatNumber: c.flat.flatNumber,
          residentName: c.name,
          status: c.flatMappingStatus,
        })),
      };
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

  // Shared by signup (new resident) and selectFlat (existing resident
  // re-choosing after being unmapped) — finds or creates the Flat, and
  // rejects if another resident already claims it.
  async claimFlat(societyId: string, flatNumber: string): Promise<Flat> {
    let flat = await this.flatRepository.findOne({
      where: { societyId, flatNumber },
    });

    if (flat) {
      const existingResident = await this.residentRepository.findOne({
        where: { flatId: flat.id },
      });
      if (existingResident) {
        throw new BadRequestException(
          `Flat ${flatNumber} in this society is already registered to another resident`,
        );
      }
    } else {
      flat = await this.flatRepository.save(
        this.flatRepository.create({ societyId, flatNumber }),
      );
    }

    return flat;
  }

  async selectFlat(residentId: string, dto: SelectFlatDto): Promise<Resident> {
    const resident = await this.findOne(residentId);
    if (resident.flatMappingStatus !== FlatMappingStatus.UNMAPPED) {
      throw new BadRequestException(
        'You already have a flat mapped or pending approval',
      );
    }

    const flat = await this.claimFlat(dto.societyId, dto.flatNumber);
    // Partial update, not a full-entity save — see the same note in
    // unmapFlat about relation-vs-column reconciliation on save().
    await this.residentRepository.update(
      { id: residentId },
      { flatId: flat.id, flatMappingStatus: FlatMappingStatus.PENDING_APPROVAL },
    );

    resident.flatId = flat.id;
    resident.flat = flat;
    resident.flatMappingStatus = FlatMappingStatus.PENDING_APPROVAL;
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
    if (resident.flatMappingStatus !== FlatMappingStatus.PENDING_APPROVAL) {
      throw new BadRequestException(
        'Only a pending request can be rejected — use unmap for an approved resident',
      );
    }
    const flatId = resident.flatId;
    const flatNumber = resident.flat?.flatNumber;

    await this.notificationsService.notify({
      userId: resident.id,
      userType: NotificationUserType.RESIDENT,
      eventType: 'flat_mapping_rejected',
      channels: [NotificationChannel.EMAIL, NotificationChannel.IN_APP],
      subject: 'Your flat mapping request was not approved',
      body: `Hi ${resident.name}, your flat mapping request for ${flatNumber} was not approved. Please contact the society admin, or sign up again with the correct flat.`,
      emailAddress: resident.email,
      relatedEntityType: 'Resident',
      relatedEntityId: resident.id,
    });

    await this.residentRepository.remove(resident);

    if (flatId) {
      const remainingResidents = await this.residentRepository.count({
        where: { flatId },
      });
      if (remainingResidents === 0) {
        await this.flatRepository.delete({ id: flatId });
      }
    }
  }

  // Unlike reject, this never deletes the Flat — an approved resident may
  // have real order history tied to it (ResidentOrder.flatId), which would
  // otherwise cascade-orphan if the flat row were removed.
  async unmapFlat(id: string): Promise<Resident> {
    const resident = await this.findOne(id);
    if (resident.flatMappingStatus !== FlatMappingStatus.APPROVED) {
      throw new BadRequestException(
        'Only an approved resident can be unmapped — use reject for a pending request',
      );
    }

    // Partial update, not a full-entity save — `resident` here still has the
    // old `flat` relation loaded, and TypeORM's relation-persistence would
    // reconcile flatId back from that relation object on a full save,
    // clobbering the null we're trying to set.
    await this.residentRepository.update(
      { id },
      { flatId: null, flatMappingStatus: FlatMappingStatus.UNMAPPED },
    );

    await this.notificationsService.notify({
      userId: resident.id,
      userType: NotificationUserType.RESIDENT,
      eventType: 'flat_mapping_unmapped',
      channels: [NotificationChannel.EMAIL, NotificationChannel.IN_APP],
      subject: 'Your flat mapping has been removed',
      body: `Hi ${resident.name}, your flat mapping has been removed by the society admin. Please open the app and select your flat again.`,
      emailAddress: resident.email,
      relatedEntityType: 'Resident',
      relatedEntityId: resident.id,
    });

    resident.flatId = null;
    resident.flat = null;
    resident.flatMappingStatus = FlatMappingStatus.UNMAPPED;
    return resident;
  }

  async updatePushToken(residentId: string, pushToken: string): Promise<void> {
    await this.residentRepository.update({ id: residentId }, { pushToken });
  }
}

function normalizeFlatNumber(flatNumber: string): string {
  return flatNumber.replace(/[^a-z0-9]/gi, '').toLowerCase();
}
