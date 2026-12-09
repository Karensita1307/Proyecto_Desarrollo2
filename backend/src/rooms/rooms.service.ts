import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Room } from '../entities/room.entity';
import { RoomType } from '../entities/room-type.entity';

@Injectable()
export class RoomsService {
  constructor(
    @InjectRepository(Room)
    private roomRepository: Repository<Room>,
    @InjectRepository(RoomType)
    private roomTypeRepository: Repository<RoomType>,
  ) {}

  // Obtener todos los tipos de habitación (Estándar, Suite, etc.)
  async getRoomTypes() {
    return this.roomTypeRepository.find();
  }

  // Obtener todas las habitaciones físicas
  async getRooms() {
    return this.roomRepository.find(); // El eager: true traerá el tipo automáticamente
  }

  // Obtener una habitación por su ID
  async getRoomById(id: string) {
    const room = await this.roomRepository.findOne({ where: { id } });
    if (!room) throw new NotFoundException('Habitación no encontrada');
    return room;
  }
    // Buscar habitaciones libres en un rango de fechas
  async getAvailableRooms(inDate: string, outDate: string, typeName?: string) {
    // 1. Buscamos todas las habitaciones (con su tipo)
    const query = this.roomRepository.createQueryBuilder('room')
      .leftJoinAndSelect('room.type', 'type')
      .where('room.estado = :estado', { estado: 'disponible' }); // Si está en mantenimiento, no se muestra

    if (typeName && typeName !== 'todas') {
      // Mapeamos el ID del frontend (estandar, suite) al nombre en la BD (Estándar, Suite)
      const mapNombres = { estandar: 'Estándar', familiar: 'Familiar', suite: 'Suite' };
      query.andWhere('type.nombre = :nombre', { nombre: mapNombres[typeName] });
    }

    const rooms = await query.getMany();
    const freeRooms = [];

    // 2. Por cada habitación, revisamos si tiene reservas que se crucen con las fechas
    for (const room of rooms) {
      const conflict = await this.roomRepository.manager.createQueryBuilder('reservations', 'res')
        .where('res.room_id = :roomId', { roomId: room.id })
        .andWhere('res.estado != :estado', { estado: 'cancelada' })
        .andWhere('res.fechaLlegada < :salida', { salida: outDate })
        .andWhere('res.fechaSalida > :llegada', { llegada: inDate })
        .getOne();

      if (!conflict) {
        freeRooms.push(room);
      }
    }

    return freeRooms;
  }
}