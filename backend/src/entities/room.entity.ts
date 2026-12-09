import { Entity, PrimaryGeneratedColumn, Column, ManyToOne, JoinColumn } from 'typeorm';
import { RoomType } from './room-type.entity';

export enum RoomStatus {
  DISPONIBLE = 'disponible',
  OCUPADA = 'ocupada',
  LIMPIEZA = 'limpieza',
  MANTENIMIENTO = 'mantenimiento',
}

@Entity('rooms')
export class Room {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ unique: true })
  numero: string; // Ej: "101", "202"

  @Column({
    type: 'enum',
    enum: RoomStatus,
    default: RoomStatus.DISPONIBLE,
  })
  estado: RoomStatus;

  @ManyToOne(() => RoomType, (type) => type.rooms, { eager: true })
  @JoinColumn({ name: 'type_id' })
  type: RoomType;
}