import { DataSource } from 'typeorm';
import * as bcrypt from 'bcrypt';
import { RoomType } from '../entities/room-type.entity';
import { Room, RoomStatus } from '../entities/room.entity';
import { User, UserRole } from '../entities/user.entity';

export async function runSeed(dataSource: DataSource) {
  const roomTypeRepo = dataSource.getRepository(RoomType);
  const roomRepo = dataSource.getRepository(Room);
  const userRepo = dataSource.getRepository(User);

  if ((await roomTypeRepo.count()) === 0) {
    console.log('🌱 Insertando datos semilla...');
    const [estandar, familiar, suite] = await roomTypeRepo.save([
      roomTypeRepo.create({ nombre: 'Estándar', descripcion: 'Cama queen, escritorio y mucha luz.', capacidad: 2, tarifaBase: 180000 }),
      roomTypeRepo.create({ nombre: 'Familiar', descripcion: 'Dos camas dobles y zona de estar.', capacidad: 4, tarifaBase: 290000 }),
      roomTypeRepo.create({ nombre: 'Suite', descripcion: 'Balcón privado, tina de baño y la mejor vista.', capacidad: 2, tarifaBase: 480000 }),
    ]);
    const roomsToCreate: Room[] = [];
    for (let i = 1; i <= 5; i++) roomsToCreate.push(roomRepo.create({ numero: `10${i}`, type: estandar, estado: RoomStatus.DISPONIBLE }));
    for (let i = 1; i <= 5; i++) roomsToCreate.push(roomRepo.create({ numero: `20${i}`, type: familiar, estado: RoomStatus.DISPONIBLE }));
    for (let i = 1; i <= 5; i++) roomsToCreate.push(roomRepo.create({ numero: `30${i}`, type: suite, estado: RoomStatus.DISPONIBLE }));
    await roomRepo.save(roomsToCreate);
    console.log('✅ 3 tipos y 15 habitaciones creados.');
  }

  // Cuentas de operación opcionales: se crean solo si las credenciales están en variables de entorno.
  const accounts = [
    { email: process.env.ADMIN_EMAIL, password: process.env.ADMIN_PASSWORD, nombre: process.env.ADMIN_NAME || 'Administrador', role: UserRole.ADMIN },
    { email: process.env.RECEPTION_EMAIL, password: process.env.RECEPTION_PASSWORD, nombre: process.env.RECEPTION_NAME || 'Recepción', role: UserRole.RECEPCIONISTA },
  ];
  for (const account of accounts) {
    if (!account.email || !account.password) continue;
    const email = account.email.toLowerCase().trim();
    if (await userRepo.findOne({ where: { email } })) continue;
    await userRepo.save(userRepo.create({ email, nombre: account.nombre, password: await bcrypt.hash(account.password, 10), role: account.role }));
    console.log(`✅ Cuenta ${account.role} creada: ${email}`);
  }
}
