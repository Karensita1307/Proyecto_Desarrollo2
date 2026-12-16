import { ReservationsService } from './reservations.service';
import { RoomStatus } from '../entities/room.entity';
import { ReservationStatus } from '../entities/reservation.entity';

function setup({ locked = true, estado = RoomStatus.DISPONIBLE, conflict = null as any, user = null as any } = {}) {
  const room = { id: 'r1', estado, type: { capacidad: 2, tarifaBase: 100 } };
  const builder = (result: any) => {
    const q: any = { getOne: async () => result };
    q.setLock = q.where = q.andWhere = () => q;
    return q;
  };
  const users = { findOne: async () => user, create: (d: any) => d, save: async (d: any) => d };
  const manager = {
    getRepository: (e: any) =>
      e.name === 'Room' ? { createQueryBuilder: () => builder(locked ? room : null), findOne: async () => room }
      : e.name === 'Reservation' ? { createQueryBuilder: () => builder(conflict) }
      : users,
    create: (_: any, d: any) => d,
    save: async (d: any) => d,
  };
  const repo: any = { find: vi.fn(), findOne: vi.fn(), save: vi.fn(async (d) => d) };
  const service = new ReservationsService(repo, { transaction: (f: any) => f(manager) } as any);
  return { service, repo };
}
const input = { roomId: 'r1', fechaLlegada: '2099-03-10', fechaSalida: '2099-03-12', huespedes: 1, nombre: 'Ana', email: 'ana@test.co' };

describe('ReservationsService', () => {
  it('calcula el total y el recargo de temporada alta', async () => {
    const { service } = setup();
    expect((await service.createReservation(input)).total).toBe(200);
    expect((await service.createReservation({ ...input, fechaLlegada: '2099-12-20', fechaSalida: '2099-12-21' })).total).toBe(120);
  });

  it.each([
    [{ fechaSalida: '2099-03-10' }], [{ fechaLlegada: '2000-01-01' }], [{ huespedes: 0 }], [{ huespedes: 3 }], [{ roomId: '' }], [{ nombre: undefined }],
  ])('rechaza datos inválidos %o', async (change) => {
    await expect(setup().service.createReservation({ ...input, ...change })).rejects.toThrow();
  });

  it.each([[{ locked: false }], [{ estado: RoomStatus.MANTENIMIENTO }], [{ conflict: {} }]])('rechaza la habitación %o', async (o) => {
    await expect(setup(o).service.createReservation(input)).rejects.toThrow();
  });

  it('reutiliza un usuario y no devuelve su contraseña', async () => {
    const { service } = setup({ user: { id: 'u', password: 'x' } });
    const saved: any = await service.createReservation({ ...input, userId: 'u' });
    expect(saved.user.password).toBeUndefined();
  });

  it('lista y busca sin contraseñas', async () => {
    const { service, repo } = setup();
    repo.find.mockResolvedValue([{ user: { password: 'x' } }, {}]);
    repo.findOne.mockResolvedValueOnce({ user: { password: 'x' } }).mockResolvedValueOnce(null);
    expect((await service.findAll())[0].user).toEqual({});
    expect((await service.findByCode('a')).user).toEqual({});
    await expect(service.findByCode('a')).rejects.toThrow();
  });

  it.each([['2099-01-01', 0], ['2000-01-01', 100]])('cobra la cancelación según las 48 h (%s)', async (fechaLlegada, cargo) => {
    const { service, repo } = setup();
    repo.findOne.mockResolvedValue({ estado: ReservationStatus.CONFIRMADA, fechaLlegada, room: { type: { tarifaBase: 100 } } });
    expect((await service.cancel('a')).cargoCancelacion).toBe(cargo);
  });

  it('no cancela una reserva finalizada', async () => {
    const { service, repo } = setup();
    repo.findOne.mockResolvedValue({ estado: ReservationStatus.FINALIZADA });
    await expect(service.cancel('a')).rejects.toThrow();
  });
});
