import {
  IsString,
  IsNotEmpty,
  IsOptional,
  IsNumber,
  IsUUID,
  MaxLength,
  Min,
  Max,
} from 'class-validator';

export class ChatDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(2000)
  message: string;

  @IsNumber()
  @IsOptional()
  @Min(1)
  @Max(10)
  topK?: number = 3; // Số documents retrieve, default 3

  @IsUUID()
  @IsOptional()
  sessionId?: string;
}
