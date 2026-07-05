import { IsUUID } from 'class-validator';

export class CreateAssignmentDto {
  @IsUUID()
  distributorId: string;

  @IsUUID()
  societyId: string;
}
