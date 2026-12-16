import { AppController } from './app.controller';
import { AuthService } from './auth/auth.service';
import { AuthController } from './auth/auth.controller';
import { JwtStrategy } from './auth/jwt.strategy';
import { RoomsService } from './rooms/rooms.service';
import { RoomsController } from './rooms/rooms.controller';
import { ReservationsController } from './reservations/reservations.controller';
import { runSeed } from './database/seed';
import * as bcrypt from 'bcrypt';

describe('AppController', () => {
  it('informa salud, versión y métricas', async () => {
    const ds: any = { query: vi.fn().mockResolvedValue([{ rooms: 15 }]) };
    const c = new AppController({} as any, ds);
    expect((await c.getHealth()).status).toBe('ok');
    expect(c.getVersion()).toHaveProperty('commit');
    expect((await c.getMetrics()) as any).toMatchObject({ rooms: 15 });
    ds.query.mockRejectedValue(new Error());
    await expect(c.getHealth()).rejects.toThrow();
  });
});

describe('Autenticación', () => {
  it('registra, inicia sesión y rechaza credenciales', async () => {
    const repo: any = { findOne: vi.fn().mockResolvedValue(null), create: (d: any) => d, save: vi.fn() };
    const service = new AuthService(repo, { sign: () => 'token' } as any);
    const controller = new AuthController(service);
    await controller.register({ email: 'a@a.co', password: 'clave', nombre: 'A' });
    await expect(controller.login({ email: 'a@a.co', password: 'clave' })).rejects.toThrow();
    repo.findOne.mockResolvedValue({ id: '1', password: await bcrypt.hash('clave', 4) });
    await expect(service.register('a@a.co', 'clave', 'A')).rejects.toThrow();
    expect((await service.login('a@a.co', 'clave')).access_token).toBe('token');
    await expect(service.login('a@a.co', 'mala')).rejects.toThrow();
    const jwt = new JwtStrategy({ getOrThrow: () => 'secreto' } as any);
    expect(await jwt.validate({ sub: '1', role: 'admin' })).toMatchObject({ userId: '1', role: 'admin' });
  });
});

describe('Habitaciones', () => {
  it('consulta, filtra y actualiza el estado', async () => {
    const q: any = { getMany: async () => [] };
    q.leftJoinAndSelect = q.where = q.andWhere = q.orderBy = () => q;
    const rooms: any = { find: async () => [], findOne: vi.fn().mockResolvedValue({ id: '1' }), save: async (d: any) => d, createQueryBuilder: () => q };
    const types: any = { find: async () => [], create: (d: any) => d, save: async (d: any) => d };
    const service = new RoomsService(rooms, types, {} as any);
    const c = new RoomsController(service);
    await c.getTypes();
    await c.getRooms();
    await c.getRoom('1');
    await service.createType({ nombre: 'x' });
    for (const type of ['suite', 'otro-id', 'todas']) await c.getAvailable('2099-01-01', '2099-01-02', type);
    await expect(service.getAvailableRooms('2099-01-02', '2099-01-01')).rejects.toThrow();
    expect(await c.updateRoom('1', { estado: 'limpieza', numero: '999' })).toEqual({ id: '1', estado: 'limpieza' });
    expect(() => c.updateRoom('1', {})).toThrow();
    rooms.findOne.mockResolvedValue(null);
    await expect(c.getRoom('1')).rejects.toThrow();
  });
});

describe('ReservationsController', () => {
  it('delega en el servicio', async () => {
    const s: any = { createReservation: vi.fn(), findAll: vi.fn(), findByCode: vi.fn(), cancel: vi.fn() };
    const c = new ReservationsController(s);
    await c.create({ roomId: '1' }, {});
    await c.create({ roomId: '1' }, { user: { userId: 'u' } });
    void c.findByCode('a');
    void c.cancel('a');
    void c.findAll();
    expect(s.createReservation).toHaveBeenCalledTimes(2);
    expect(s.cancel).toHaveBeenCalledWith('a');
  });
});

describe('Datos semilla', () => {
  it('crea datos solo cuando faltan', async () => {
    const repo = () => ({ count: vi.fn().mockResolvedValue(0), create: (d: any) => d, save: vi.fn(async (d: any) => d), findOne: vi.fn().mockResolvedValue(null) });
    const repos: any = { RoomType: repo(), Room: repo(), User: repo() };
    const ds: any = { getRepository: (e: any) => repos[e.name] };
    vi.stubEnv('ADMIN_EMAIL', 'admin@test.co');
    vi.stubEnv('ADMIN_PASSWORD', 'clave');
    await runSeed(ds);
    expect(repos.Room.save.mock.calls[0][0]).toHaveLength(15);
    repos.RoomType.count.mockResolvedValue(3);
    repos.User.findOne.mockResolvedValue({});
    await runSeed(ds);
    expect(repos.User.save).toHaveBeenCalledTimes(1);
    vi.unstubAllEnvs();
  });
});
