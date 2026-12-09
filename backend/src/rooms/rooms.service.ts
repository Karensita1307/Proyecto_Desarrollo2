import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Room, RoomStatus } from '../entities/room.entity';
import { RoomType } from '../entities/room-type.entity';
import { Reservation, ReservationStatus } from '../entities/reservation.entity';

@Injectable()
export class RoomsService {
  constructor(
    @InjectRepository(Room) private readonly roomRepository: Repository<Room>,
    @InjectRepository(RoomType) private readonly roomTypeRepository: Repository<RoomType>,
    @InjectRepository(Reservation) private readonly reservationRepository: Repository<Reservation>,
  ) {}

  getRoomTypes() { return this.roomTypeRepository.find({ order: { tarifaBase: 'ASC' } }); }
  getRooms() { return this.roomRepository.find({ relations: { type: true }, order: { numero: 'ASC' } }); }

  async getRoomById(id: string) {
    const room = await this.roomRepository.findOne({ where: { id }, relations: { type: true } });
    if (!room) throw new NotFoundException('Habitación no encontrada');
    return room;
  }

  async getAvailableRooms(inDate: string, outDate: string, typeId?: string) {
    if (!inDate || !outDate || outDate <= inDate) throw new BadRequestException('Indica un rango de fechas válido.');
    const query = this.roomRepository.createQueryBuilder('room')
      .leftJoinAndSelect('room.type', 'type')
      .where('room.estado = :estado', { estado: RoomStatus.DISPONIBLE })
      .andWhere(`NOT EXISTS (
        SELECT 1 FROM reservations res
        WHERE res.room_id = room.id
          AND res.estado <> :cancelada
          AND res."fechaLlegada" < :salida
          AND res."fechaSalida" > :llegada
      )`, { cancelada: ReservationStatus.CANCELADA, salida: outDate, llegada: inDate });
    if (typeId && typeId !== 'todas') {
      const names: Record<string, string> = { estandar: 'Estándar', familiar: 'Familiar', suite: 'Suite' };
      if (names[typeId]) query.andWhere('type.nombre = :nombre', { nombre: names[typeId] });
      else query.andWhere('type.id = :typeId', { typeId });
    }
    return query.orderBy('room.numero', 'ASC').getMany();
  }

  async createType(data: Partial<RoomType>) { return this.roomTypeRepository.save(this.roomTypeRepository.create(data)); }
  async updateRoom(id: string, data: Partial<Room>) {
    const room = await this.getRoomById(id);
    Object.assign(room, data);
    return this.roomRepository.save(room);
  }
}
