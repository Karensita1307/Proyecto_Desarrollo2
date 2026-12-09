import { DataSource } from 'typeorm';
import { RoomType } from '../entities/room-type.entity';
import { Room, RoomStatus } from '../entities/room.entity';

export async function runSeed(dataSource: DataSource) {
  const roomTypeRepo = dataSource.getRepository(RoomType);
  const roomRepo = dataSource.getRepository(Room);

  // Verificamos si ya hay datos para no duplicar
  const count = await roomTypeRepo.count();
  if (count > 0) return;

  console.log('🌱 Insertando datos semilla...');

  // 1. Crear los 3 tipos de habitación
  const estandar = roomTypeRepo.create({
    nombre: 'Estándar',
    descripcion: 'Cama queen, escritorio y mucha luz.',
    capacidad: 2,
    tarifaBase: 180000,
  });
  
  const familiar = roomTypeRepo.create({
    nombre: 'Familiar',
    descripcion: 'Dos camas dobles y zona de estar.',
    capacidad: 4,
    tarifaBase: 290000,
  });

  const suite = roomTypeRepo.create({
    nombre: 'Suite',
    descripcion: 'Balcón privado, tina de baño y la mejor vista.',
    capacidad: 2,
    tarifaBase: 480000,
  });

  await roomTypeRepo.save([estandar, familiar, suite]);

  // 2. Crear las 15 habitaciones (Piso 1, 2 y 3)
  const roomsToCreate = [];
  
  // Piso 1: 5 Estándar
  for (let i = 1; i <= 5; i++) {
    roomsToCreate.push(roomRepo.create({ numero: `10${i}`, type: estandar, estado: RoomStatus.DISPONIBLE }));
  }
  // Piso 2: 5 Familiar
  for (let i = 1; i <= 5; i++) {
    roomsToCreate.push(roomRepo.create({ numero: `20${i}`, type: familiar, estado: RoomStatus.DISPONIBLE }));
  }
  // Piso 3: 5 Suite
  for (let i = 1; i <= 5; i++) {
    roomsToCreate.push(roomRepo.create({ numero: `30${i}`, type: suite, estado: RoomStatus.DISPONIBLE }));
  }

  await roomRepo.save(roomsToCreate);

  console.log('✅ Datos semilla insertados correctamente.');
}