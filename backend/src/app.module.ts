import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { DataSource } from 'typeorm';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { AuthModule } from './auth/auth.module';
import { RoomsModule } from './rooms/rooms.module';
import { ReservationsModule } from './reservations/reservations.module';
import { User } from './entities/user.entity';
import { RoomType } from './entities/room-type.entity';
import { Room } from './entities/room.entity';
import { Reservation } from './entities/reservation.entity';
import { runSeed } from './database/seed';
import { InitialSchema1730000000000 } from './database/migrations/1730000000000-InitialSchema';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    TypeOrmModule.forRootAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: (config: ConfigService) => {
        const url = config.get<string>('DATABASE_URL');
        if (!url) throw new Error('Falta configurar DATABASE_URL en el entorno.');
        return {
          type: 'postgres' as const,
          url,
          autoLoadEntities: true,
          entities: [User, RoomType, Room, Reservation],
          migrations: [InitialSchema1730000000000],
          migrationsRun: true,
          synchronize: false,
          ssl: url.includes('neon.tech') ? { rejectUnauthorized: false } : false,
          extra: { max: 5, connectionTimeoutMillis: 10000 },
        };
      },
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
