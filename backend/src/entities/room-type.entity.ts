import { Entity, PrimaryGeneratedColumn, Column, OneToMany } from 'typeorm';
import { Room } from './room.entity';

@Entity('room_types')
export class RoomType {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column()
  nombre: string; // Ej: "Estándar", "Suite"

  @Column('text')
  descripcion: string;

  @Column('int')
  capacidad: number;

  @Column('decimal', { precision: 10, scale: 2 })
  tarifaBase: number;

  @OneToMany(() => Room, (room) => room.type)
  rooms: Room[];
}