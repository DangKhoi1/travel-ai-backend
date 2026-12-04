import { ExecutionContext, ForbiddenException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Reflector } from '@nestjs/core';
import { PermissionsGuard } from './permissions.guard';
import type { PermissionsService } from '../permissions/permissions.service';

describe('PermissionsGuard', () => {
  const makeContext = (role?: string) =>
    ({
      getHandler: () => ({}),
      getClass: () => ({}),
      switchToHttp: () => ({
        getRequest: () => ({ user: role ? { role } : undefined }),
      }),
    }) as unknown as ExecutionContext;

  it('allows public routes', async () => {
    const reflector = {
      getAllAndOverride: jest.fn().mockReturnValueOnce(true),
    } as unknown as Reflector;
    const guard = new PermissionsGuard(
      reflector,
      {} as PermissionsService,
      { get: jest.fn() } as unknown as ConfigService,
    );
    await expect(guard.canActivate(makeContext())).resolves.toBe(true);
  });

  it('denies user without required permission', async () => {
    const reflector = {
      getAllAndOverride: jest
        .fn()
        .mockReturnValueOnce(false)
        .mockReturnValueOnce('Delete User'),
    } as unknown as Reflector;
    const permissionsService = {
      roleHasPermission: jest.fn().mockResolvedValue(false),
    } as unknown as PermissionsService;
    const guard = new PermissionsGuard(reflector, permissionsService, {
      get: jest.fn().mockReturnValue('true'),
    } as unknown as ConfigService);

    await expect(guard.canActivate(makeContext('USER'))).rejects.toThrow(
      ForbiddenException,
    );
  });

  it('allows user with matching permission', async () => {
    const reflector = {
      getAllAndOverride: jest
        .fn()
        .mockReturnValueOnce(false)
        .mockReturnValueOnce('Delete User'),
    } as unknown as Reflector;
    const permissionsService = {
      roleHasPermission: jest.fn().mockResolvedValue(true),
    } as unknown as PermissionsService;
    const guard = new PermissionsGuard(reflector, permissionsService, {
      get: jest.fn().mockReturnValue('true'),
    } as unknown as ConfigService);

    await expect(guard.canActivate(makeContext('ADMIN'))).resolves.toBe(true);
  });
});
