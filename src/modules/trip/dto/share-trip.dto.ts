import { IsBoolean, IsOptional } from 'class-validator';

export class ShareTripDto {
  @IsBoolean()
  @IsOptional()
  enabled?: boolean;
}
