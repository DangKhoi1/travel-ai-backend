import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { UpdateProfileDto } from './update-profile.dto';

describe('Self-service profile validation', () => {
  it('accepts the profile fields sent by the frontend', async () => {
    const dto = plainToInstance(UpdateProfileDto, {
      fullName: 'Traveler',
      phoneNumber: '',
      hobbies: 'Nature',
      gender: 'other',
      birthYear: 2000,
    });
    expect(
      await validate(dto, { whitelist: true, forbidNonWhitelisted: true }),
    ).toEqual([]);
  });

  it('rejects account administration fields and invalid birth years', async () => {
    const dto = plainToInstance(UpdateProfileDto, {
      isActive: false,
      password: 'changed',
      birthYear: 1800,
    });
    const errors = await validate(dto, {
      whitelist: true,
      forbidNonWhitelisted: true,
    });
    expect(errors.map((error) => error.property).sort()).toEqual([
      'birthYear',
      'isActive',
      'password',
    ]);
  });
});
