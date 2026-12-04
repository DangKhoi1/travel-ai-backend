import { PartialType, PickType } from '@nestjs/mapped-types';
import { IsInt, IsOptional, IsString, Max, Min } from 'class-validator';
import { CreateUserDto } from './create-user.dto';

export class UpdateProfileDto extends PartialType(
  PickType(CreateUserDto, ['fullName', 'email', 'avatar'] as const),
) {
  @IsOptional()
  @IsString()
  phoneNumber?: string;

  @IsOptional()
  @IsString()
  hobbies?: string;

  @IsOptional()
  @IsString()
  gender?: string;

  @IsOptional()
  @IsInt()
  @Min(1900)
  @Max(new Date().getFullYear())
  birthYear?: number;
}
