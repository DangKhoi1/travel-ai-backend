import {
  IsEmail,
  IsNotEmpty,
  IsOptional,
  IsString,
  IsInt,
  Matches,
  MaxLength,
  MinLength,
} from 'class-validator';

export class CreateAuthDto {
  @IsString()
  @IsNotEmpty()
  @Matches(/^[a-zA-Z0-9_.]{3,30}$/, {
    message:
      'Username must be 3-30 characters (letters, numbers, underscore, dot)',
  })
  username: string;

  @IsString()
  @IsNotEmpty()
  @Matches(/^(0|\+84)[0-9]{9,10}$/, {
    message: 'Invalid Vietnamese phone number',
  })
  phoneNumber: string;

  @IsString()
  @IsEmail()
  @IsOptional()
  email?: string;

  @IsString()
  @IsNotEmpty()
  @MinLength(8)
  @MaxLength(72)
  @Matches(/^(?=.*[A-Za-z])(?=.*\d).+$/, {
    message: 'Password must contain at least one letter and one number',
  })
  password: string;

  @IsString()
  @IsOptional()
  fullName?: string;

  @IsString()
  @IsOptional()
  avatar?: string;

  @IsString()
  @IsOptional()
  gender?: string;

  @IsInt()
  @IsOptional()
  birthYear?: number;

  @IsString()
  @IsOptional()
  hobbies?: string;
}
