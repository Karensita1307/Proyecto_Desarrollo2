import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { User } from './entities/user.entity';
import { AuthModule } from './auth/auth.module';
import { RoomType } from './entities/room-type.entity';
import { Room } from './entities/room.entity';
import { runSeed } from './database/seed';
import { DataSource } from 'typeorm';
import { RoomsModule } from './rooms/rooms.module';
import { Reservation } from './entities/reservation.entity';
import { ReservationsModule } from './reservations/reservations.module';
import { ReservationsService } from './reservations/reservations.service';


@Module({
  imports: [
    // Permite leer el archivo .env
    ConfigModule.forRoot({ isGlobal: true }),
    
    // Configura la conexión a Neon (PostgreSQL)
    TypeOrmModule.forRootAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: (config: ConfigService) => ({
        type: 'postgres',
        url: config.get<string>('DATABASE_URL'),
        autoLoadEntities: true,
        entities: [User,RoomType, Room,Reservation],
        synchronize: false, // En producción usaremos migraciones
        ssl: { rejectUnauthorized: false },
      }),
dataSourceFactory: async (options) => {
        const dataSource = await new DataSource(options).initialize();
        await runSeed(dataSource); 
        return dataSource;
      },
    }),
    AuthModule,
    RoomsModule,
    ReservationsModule,
  ],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}