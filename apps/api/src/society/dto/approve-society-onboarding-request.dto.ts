import { IsInt, Max, Min } from 'class-validator';

export class ApproveSocietyOnboardingRequestDto {
  @IsInt()
  @Min(1)
  @Max(31)
  cutoffDayOfMonth: number;
}
