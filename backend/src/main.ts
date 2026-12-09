import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);

  // Permite que el frontend (en otro origen) llame a la API
  app.enableCors({
    origin: true,
    credentials: true,
  });

  const port = process.env.PORT ?? 3000;
  await app.listen(port, '0.0.0.0');
  console.log(`Hotel Kajuol API escuchando en el puerto ${port}`);
}

bootstrap(); // <-- OJO AQUÍ: Sin la palabra 'await' al principio