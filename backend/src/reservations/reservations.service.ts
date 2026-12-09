import { Injectable, BadRequestException, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, DataSource } from 'typeorm';
import { Reservation, ReservationStatus } from '../entities/reservation.entity';
import { Room, RoomStatus } from '../entities/room.entity';
import { User, UserRole } from '../entities/user.entity';
import * as crypto from 'crypto';
import * as bcrypt from 'bcrypt';

@Injectable()
export class ReservationsService {
  constructor(
    @InjectRepository(Reservation) private readonly reservationRepository: Repository<Reservation>,
    private readonly dataSource: DataSource,
  ) {}

  private generateCode() { return `KAJ-${crypto.randomBytes(4).toString('hex').toUpperCase()}`; }
  private isHighSeason(date: Date) {
    const m = date.getUTCMonth() + 1; const d = date.getUTCDate();
    return (m === 12 && d >= 15) || (m === 1 && d <= 15) || (m === 6 && d >= 15) || (m === 7 && d <= 15);
  }
  private calculateTotal(start: Date, end: Date, rate: number) {
    let total = 0; let nights = 0;
    for (const day = new Date(start); day < end; day.setUTCDate(day.getUTCDate() + 1)) {
      total += rate * (this.isHighSeason(day) ? 1.2 : 1); nights++;
    }
    if (!nights) throw new BadRequestException('La fecha de salida debe ser posterior a la llegada.');
    return Math.round(total);
  }

  async createReservation(input: { userId?: string; roomId: string; fechaLlegada: string; fechaSalida: string; huespedes: number; nombre?: string; email?: string }) {
    const start = new Date(`${input.fechaLlegada}T00:00:00.000Z`);
    const end = new Date(`${input.fechaSalida}T00:00:00.000Z`);
    if (!input.roomId || isNaN(start.getTime()) || isNaN(end.getTime()) || end <= start) throw new BadRequestException('Datos de reserva o fechas inválidos.');
    const todayColombia = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Bogota' }).format(new Date());
    if (input.fechaLlegada < todayColombia) throw new BadRequestException('No puedes reservar fechas pasadas.');
    if (!Number.isInteger(Number(input.huespedes)) || Number(input.huespedes) < 1) throw new BadRequestException('Número de huéspedes inválido.');

    return this.dataSource.transaction(async (manager) => {
      // El bloqueo de fila evita que dos solicitudes reserven la misma habitación simultáneamente.
      const roomRepository = manager.getRepository(Room);
      const lockedRoom = await roomRepository.createQueryBuilder('room')
        .setLock('pessimistic_write')
        .where('room.id = :id', { id: input.roomId })
        .getOne();
      if (!lockedRoom) throw new NotFoundException('Habitación no encontrada.');
      const room = await roomRepository.findOne({ where: { id: input.roomId }, relations: { type: true } });
      if (!room) throw new NotFoundException('Habitación no encontrada.');
      if (room.estado !== RoomStatus.DISPONIBLE) throw new BadRequestException('La habitación no está operativa para reservar.');
      if (Number(input.huespedes) > room.type.capacidad) throw new BadRequestException(`La habitación admite máximo ${room.type.capacidad} huéspedes.`);
      const conflict = await manager.getRepository(Reservation).createQueryBuilder('res')
        .where('res.room_id = :roomId', { roomId: room.id })
        .andWhere('res.estado <> :cancelada', { cancelada: ReservationStatus.CANCELADA })
        .andWhere('res."fechaLlegada" < :salida', { salida: input.fechaSalida })
        .andWhere('res."fechaSalida" > :llegada', { llegada: input.fechaLlegada }).getOne();
      if (conflict) throw new BadRequestException('La habitación ya está reservada para esas fechas.');

      const users = manager.getRepository(User);
      let user = input.userId ? await users.findOne({ where: { id: input.userId } }) : null;
      if (!user && input.email) user = await users.findOne({ where: { email: input.email.toLowerCase().trim() } });
      if (!user) {
        if (!input.nombre || !input.email) throw new BadRequestException('Ingresa nombre y correo del huésped.');
        user = users.create({ nombre: input.nombre.trim(), email: input.email.toLowerCase().trim(), password: await bcrypt.hash(crypto.randomBytes(24).toString('hex'), 10), role: UserRole.HUESPED });
        user = await users.save(user);
      }
      const reservation = manager.create(Reservation, {
        codigo: this.generateCode(), fechaLlegada: input.fechaLlegada as any, fechaSalida: input.fechaSalida as any,
        huespedes: Number(input.huespedes), total: this.calculateTotal(start, end, Number(room.type.tarifaBase)),
        estado: ReservationStatus.CONFIRMADA, user, room,
      });
      const saved = await manager.save(reservation);
      if (saved.user) delete (saved.user as any).password;
      return saved;
    });
  }

  async findAll() {
    const rows = await this.reservationRepository.find({ relations: { room: true, user: true }, order: { createdAt: 'DESC' } });
    rows.forEach((row) => { if (row.user) delete (row.user as any).password; });
    return rows;
  }
  async findByCode(code: string) {
    const reservation = await this.reservationRepository.findOne({ where: { codigo: code.toUpperCase() }, relations: { room: true, user: true } });
    if (!reservation) throw new NotFoundException('No encontramos una reserva con ese código.');
    if (reservation.user) delete (reservation.user as any).password;
    return reservation;
  }
  async cancel(code: string) {
    const reservation = await this.findByCode(code);
    if (reservation.estado !== ReservationStatus.CONFIRMADA && reservation.estado !== ReservationStatus.PENDIENTE) throw new BadRequestException('Esta reserva ya no se puede cancelar.');
    const arrival = new Date(`${String(reservation.fechaLlegada).slice(0, 10)}T00:00:00-05:00`);
    const hoursUntilArrival = (arrival.getTime() - Date.now()) / 3600000;
    reservation.cargoCancelacion = hoursUntilArrival < 48 ? Number(reservation.room.type.tarifaBase) : 0;
    reservation.estado = ReservationStatus.CANCELADA;
    return this.reservationRepository.save(reservation);
  }
}
