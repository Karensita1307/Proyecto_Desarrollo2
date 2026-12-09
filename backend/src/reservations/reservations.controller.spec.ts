import { Test, TestingModule } from '@nestjs/testing';
import { ReservationsController } from './reservations.controller';
import { ReservationsService } from './reservations.service';

describe('ReservationsController', () => {
  let controller: ReservationsController;
  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [ReservationsController],
      providers: [{ provide: ReservationsService, useValue: { createReservation: vi.fn(), findAll: vi.fn(), findByCode: vi.fn(), cancel: vi.fn() } }],
    }).compile();
    controller = module.get<ReservationsController>(ReservationsController);
  });
  it('should be defined', () => expect(controller).toBeDefined());
});
