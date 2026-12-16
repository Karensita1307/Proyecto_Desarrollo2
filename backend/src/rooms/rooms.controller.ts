import { Controller, Get, Param, Query, Patch, Body, UseGuards, BadRequestException } from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import { Roles } from '../auth/roles.decorator';
import { RolesGuard } from '../auth/roles.guard';
import { UserRole } from '../entities/user.entity';
import { RoomStatus } from '../entities/room.entity';
import { RoomsService } from './rooms.service';

@Controller('rooms')
export class RoomsController {
  constructor(private readonly roomsService: RoomsService) {}

  @Get('available')
  getAvailable(@Query('in') inDate: string, @Query('out') outDate: string, @Query('type') typeId: string) {
    return this.roomsService.getAvailableRooms(inDate, outDate, typeId);
  }
  @Get('types') getTypes() { return this.roomsService.getRoomTypes(); }
  @Get() getRooms() { return this.roomsService.getRooms(); }
  @Get(':id') getRoom(@Param('id') id: string) { return this.roomsService.getRoomById(id); }
  @UseGuards(AuthGuard('jwt'), RolesGuard)
  @Roles(UserRole.ADMIN, UserRole.RECEPCIONISTA)
  @Patch(':id') updateRoom(@Param('id') id: string, @Body() body: any) {
    if (!Object.values(RoomStatus).includes(body?.estado)) throw new BadRequestException('Estado de habitación inválido.');
    return this.roomsService.updateRoom(id, { estado: body.estado });
  }
}
