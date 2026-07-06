import { IsBoolean } from 'class-validator';

export class SetPackedDto {
  @IsBoolean()
  packed: boolean;
}
