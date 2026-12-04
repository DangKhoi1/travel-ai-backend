import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Reflector } from '@nestjs/core';
import { PERMISSION_KEY } from '../common/decorators/permission.decorator';
import { IS_PUBLIC_KEY } from '../common/decorators/public.decorator';
import { PermissionsService } from '../permissions/permissions.service';

@Injectable()
export class PermissionsGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    private readonly permissionsService: PermissionsService,
    private readonly configService: ConfigService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const isPublic = this.reflector.getAllAndOverride<boolean>(IS_PUBLIC_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);
    if (isPublic) return true;

    if (this.configService.get<string>('PERMISSIONS_ENFORCED') === 'false') {
      return true;
    }

    const permissionName = this.reflector.getAllAndOverride<string>(
      PERMISSION_KEY,
      [context.getHandler(), context.getClass()],
    );
    if (!permissionName) return true;

    const user = context
      .switchToHttp()
      .getRequest<{ user?: { role?: string } }>().user;
    if (!user?.role) {
      throw new ForbiddenException('Bạn không có quyền thực hiện thao tác này');
    }

    const allowed = await this.permissionsService.roleHasPermission(
      user.role,
      permissionName,
    );
    if (!allowed) {
      throw new ForbiddenException('Bạn không có quyền thực hiện thao tác này');
    }
    return true;
  }
}
