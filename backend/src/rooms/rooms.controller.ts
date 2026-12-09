import { Controller, Get, Param, Query } from '@nestjs/common';
import { RoomsService } from './rooms.service';

@Controller('rooms')
export class RoomsController {
  constructor(private readonly roomsService: RoomsService) {}
    @Get('available')
  async getAvailable(
    @Query('in') inDate: string,
    @Query('out') outDate: string,
    @Query('type') typeId: string,
  ) {
    return this.roomsService.getAvailableRooms(inDate, outDate, typeId);
  }

  @Get('types')
  getTypes() {
    return this.roomsService.getRoomTypes();
  }

  @Get()
  getRooms() {
    return this.roomsService.getRooms();
  }

  @Get(':id')
  getRoom(@Param('id') id: string) {
    return this.roomsService.getRoomById(id);
  }
}