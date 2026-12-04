import { Logger } from '@nestjs/common';
import type { ConfigService } from '@nestjs/config';
import { createHmac } from 'crypto';

const logger = new Logger('EnvValidation');
const MIN_SECRET_LENGTH = 32;
const FORBIDDEN_SECRETS = new Set([
  'default-secret',
  'change-me',
  'change-me-too',
]);

function readStr(value: unknown): string {
  return typeof value === 'string' ? value.trim() : '';
}

export function validateEnv(config: Record<string, unknown>) {
  const nodeEnv = readStr(config.NODE_ENV) || 'development';
  const isProd = nodeEnv === 'production';

  const jwtSecret = readStr(config.JWT_SECRET);
  if (
    jwtSecret.length < MIN_SECRET_LENGTH ||
    FORBIDDEN_SECRETS.has(jwtSecret)
  ) {
    throw new Error(
      `JWT_SECRET must be at least ${MIN_SECRET_LENGTH} characters and not a placeholder.`,
    );
  }

  const refreshSecret = readStr(config.JWT_REFRESH_SECRET);
  if (isProd && !refreshSecret) {
    throw new Error('JWT_REFRESH_SECRET is required in production.');
  }
  if (refreshSecret) {
    if (
      refreshSecret.length < MIN_SECRET_LENGTH ||
      FORBIDDEN_SECRETS.has(refreshSecret)
    ) {
      throw new Error(
        `JWT_REFRESH_SECRET must be at least ${MIN_SECRET_LENGTH} characters and not a placeholder.`,
      );
    }
    if (refreshSecret === jwtSecret) {
      throw new Error('JWT_REFRESH_SECRET must differ from JWT_SECRET.');
    }
  } else {
    logger.warn(
      'JWT_REFRESH_SECRET is not set; deriving ephemeral dev refresh secret from JWT_SECRET.',
    );
  }

  if (isProd && !readStr(config.DB_PASSWORD)) {
    throw new Error('DB_PASSWORD is required in production.');
  }

  return config;
}

export function getJwtSecret(configService: ConfigService): string {
  const secret = configService.get<string>('JWT_SECRET')?.trim();
  if (!secret || secret.length < MIN_SECRET_LENGTH) {
    throw new Error('JWT_SECRET is missing or too short.');
  }
  return secret;
}

export function getJwtRefreshSecret(configService: ConfigService): string {
  const refreshSecret = configService.get<string>('JWT_REFRESH_SECRET')?.trim();
  if (refreshSecret && refreshSecret.length >= MIN_SECRET_LENGTH) {
    return refreshSecret;
  }
  if (configService.get<string>('NODE_ENV') === 'production') {
    throw new Error('JWT_REFRESH_SECRET is required in production.');
  }
  const accessSecret = getJwtSecret(configService);
  return createHmac('sha256', accessSecret)
    .update('refresh-token')
    .digest('hex');
}
