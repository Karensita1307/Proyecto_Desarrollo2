import { Controller, Post, Get, Body, UseGuards, Req, Param, Patch } from '@nestjs/common';
import { ReservationsService } from './reservations.service';
import { AuthGuard } from '@nestjs/passport';
import { Roles } from '../auth/roles.decorator';
import { RolesGuard } from '../auth/roles.guard';
import { UserRole } from '../entities/user.entity';

@Controller('reservations')
export class ReservationsController {
  constructor(private readonly reservationsService: ReservationsService) {}
  @Post()
  async create(@Body() body: any, @Req() req: any) {
    return this.reservationsService.createReservation({
      userId: req.user?.userId, roomId: body.roomId, fechaLlegada: body.fechaLlegada,
      fechaSalida: body.fechaSalida, huespedes: Number(body.huespedes), nombre: body.nombre, email: body.email,
    });
  }
  @Get('code/:code') findByCode(@Param('code') code: string) { return this.reservationsService.findByCode(code); }
  @Patch('code/:code/cancel') cancel(@Param('code') code: string) { return this.reservationsService.cancel(code); }
  @UseGuards(AuthGuard('jwt'), RolesGuard)
  @Roles(UserRole.ADMIN, UserRole.RECEPCIONISTA)
  @Get() findAll() { return this.reservationsService.findAll(); }
}
