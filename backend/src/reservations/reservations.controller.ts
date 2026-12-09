import { Controller, Post, Get, Body, UseGuards, Req } from '@nestjs/common';
import { ReservationsService } from './reservations.service';
import { AuthGuard } from '@nestjs/passport';

@Controller('reservations')
export class ReservationsController {
  constructor(private readonly reservationsService: ReservationsService) {}

  // Ruta protegida: Solo usuarios logueados pueden reservar
  @UseGuards(AuthGuard('jwt'))
  @Post()
  async create(@Body() body: any, @Req() req: any) {
    // req.user viene del JwtStrategy
    return this.reservationsService.createReservation(
      req.user.userId,
      body.roomId,
      new Date(body.fechaLlegada),
      new Date(body.fechaSalida),
      body.huespedes
    );
  }

  @Get()
  async findAll() {
    return this.reservationsService.findAll();
  }
}