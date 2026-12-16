import { Test } from '@nestjs/testing';
import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { AppModule } from '../src/app.module';

describe('API (e2e)', () => {
  let app: INestApplication;

  beforeAll(async () => {
    const module = await Test.createTestingModule({ imports: [AppModule] }).compile();
    app = module.createNestApplication();
    await app.init();
  });
  afterAll(async () => {
    await app?.close();
  });

  it('responde /health', () => request(app.getHttpServer()).get('/health').expect(200));

  it('no permite editar habitaciones sin sesión', () =>
    request(app.getHttpServer()).patch('/rooms/x').send({ estado: 'disponible' }).expect(401));

  it('con dos reservas simultáneas solo confirma una', async () => {
    const server = app.getHttpServer();
    const rooms = await request(server).get('/rooms').expect(200);
    const year = new Date().getFullYear() + 1 + Math.floor(Math.random() * 500);
    const book = (email: string) =>
      request(server).post('/reservations').send({
        roomId: rooms.body[0].id, fechaLlegada: `${year}-03-10`, fechaSalida: `${year}-03-12`,
        huespedes: 1, nombre: 'Prueba', email,
      });
    const results = await Promise.all([book('a@test.co'), book('b@test.co')]);
    expect(results.map((r) => r.status).sort()).toEqual([201, 400]);
  });
});
