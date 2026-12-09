import { Injectable, BadRequestException, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, DataSource } from 'typeorm';
import { Reservation, ReservationStatus } from '../entities/reservation.entity';
import { Room } from '../entities/room.entity';
import { User } from '../entities/user.entity';
import * as crypto from 'crypto';
import { RoomType } from 'src/entities/room-type.entity';

@Injectable()
export class ReservationsService {
  constructor(
    @InjectRepository(Reservation)
    private reservationRepository: Repository<Reservation>,
    private dataSource: DataSource,
  ) {}

  private generateCode(): string {
    return 'KAJ-' + crypto.randomBytes(3).toString('hex').toUpperCase();
  }

  private calculateTotal(llegada: Date, salida: Date, tarifaBase: number): number {
    const diffTime = Math.abs(salida.getTime() - llegada.getTime());
    const noches = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    if (noches <= 0) throw new BadRequestException('Fechas inválidas');
    return noches * Number(tarifaBase);
  }

  async createReservation(userId: string, roomId: string, fechaLlegada: Date, fechaSalida: Date, huespedes: number) {
    return await this.dataSource.transaction(async (manager) => {
      
      // 1. Traemos la habitación con su tipo usando QueryBuilder
      const room = await manager.createQueryBuilder(Room, 'room')
        .leftJoinAndSelect('room.type', 'type')
        .where('room.id = :id', { id: roomId })
        .getOne();

      if (!room) throw new NotFoundException('Habitación no encontrada');

      // 2. Aplicamos el bloqueo pesimista SOLO a la tabla rooms
      await manager.createQueryBuilder()
        .setLock('pessimistic_write')
        .where('id = :id', { id: roomId })
        .from(Room, 'room')
        .execute();

      // 3. Verificamos si hay solapamiento de fechas
      const conflict = await manager.createQueryBuilder(Reservation, 'res')
        .where('res.room_id = :roomId', { roomId })
        .andWhere('res.estado != :estado', { estado: ReservationStatus.CANCELADA })
        .andWhere('res.fechaLlegada < :salida', { salida: fechaSalida })
        .andWhere('res.fechaSalida > :llegada', { llegada: fechaLlegada })
        .getOne();

      if (conflict) {
        throw new BadRequestException('La habitación ya está reservada para esas fechas');
      }

      // 4. Validar capacidad
      if (huespedes > room.type.capacidad) {
        throw new BadRequestException(`La habitación solo permite ${room.type.capacidad} huéspedes`);
      }

      // 5. Calcular total
      const total = this.calculateTotal(fechaLlegada, fechaSalida, room.type.tarifaBase);

      // 6. Crear la reserva
      const newReservation = manager.create(Reservation, {
        codigo: this.generateCode(),
        fechaLlegada,
        fechaSalida,
        huespedes,
        total,
        estado: ReservationStatus.CONFIRMADA,
        user: { id: userId } as User,
        room: { id: roomId } as Room,
      });

      return await manager.save(newReservation);
    });
  }

  async findAll() {
    return this.reservationRepository.find();
  }
}