import { RolesGuard } from './roles.guard';

const context = (role?: string) =>
  ({ getHandler: () => null, getClass: () => null, switchToHttp: () => ({ getRequest: () => ({ user: role ? { role } : undefined }) }) }) as any;
const guard = (roles?: string[]) => new RolesGuard({ getAllAndOverride: () => roles } as any);

describe('RolesGuard', () => {
  it('permite rutas sin roles', () => expect(guard().canActivate(context())).toBe(true));
  it('permite solo el rol requerido', () => {
    expect(guard(['admin']).canActivate(context('admin'))).toBe(true);
    expect(guard(['admin']).canActivate(context('huesped'))).toBe(false);
    expect(guard(['admin']).canActivate(context())).toBe(false);
  });
});
