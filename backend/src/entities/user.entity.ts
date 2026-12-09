import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn } from 'typeorm';

export enum UserRole {
  ADMIN = 'admin',
  RECEPCIONISTA = 'recepcionista',
  HUESPED = 'huesped',
}

@Entity('users')
export class User {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ unique: true })
  email: string;

  @Column()
  password: string; // Aquí guardaremos la contraseña encriptada

  @Column()
  nombre: string;

  @Column({
    type: 'enum',
    enum: UserRole,
    default: UserRole.HUESPED,
  })
  role: UserRole;

  @CreateDateColumn()
  createdAt: Date;
}