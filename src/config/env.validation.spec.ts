import { validateEnv } from './env.validation';

describe('validateEnv', () => {
  const validJwt = 'a'.repeat(32);
  const validRefresh = 'b'.repeat(32);

  it('accepts strong distinct secrets', () => {
    expect(() =>
      validateEnv({
        NODE_ENV: 'production',
        JWT_SECRET: validJwt,
        JWT_REFRESH_SECRET: validRefresh,
        DB_PASSWORD: 'strong-db-password',
      }),
    ).not.toThrow();
  });

  it('rejects missing or short JWT_SECRET', () => {
    expect(() => validateEnv({ JWT_SECRET: 'short' })).toThrow(/JWT_SECRET/);
    expect(() => validateEnv({})).toThrow(/JWT_SECRET/);
  });

  it('rejects identical JWT_SECRET and JWT_REFRESH_SECRET', () => {
    expect(() =>
      validateEnv({
        JWT_SECRET: validJwt,
        JWT_REFRESH_SECRET: validJwt,
      }),
    ).toThrow(/differ/);
  });

  it('requires JWT_REFRESH_SECRET and DB_PASSWORD in production', () => {
    expect(() =>
      validateEnv({
        NODE_ENV: 'production',
        JWT_SECRET: validJwt,
        DB_PASSWORD: 'ok',
      }),
    ).toThrow(/JWT_REFRESH_SECRET/);

    expect(() =>
      validateEnv({
        NODE_ENV: 'production',
        JWT_SECRET: validJwt,
        JWT_REFRESH_SECRET: validRefresh,
      }),
    ).toThrow(/DB_PASSWORD/);
  });
});
