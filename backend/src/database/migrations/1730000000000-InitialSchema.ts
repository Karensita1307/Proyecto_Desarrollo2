import { MigrationInterface, QueryRunner } from 'typeorm';

export class InitialSchema1730000000000 implements MigrationInterface {
  name = 'InitialSchema1730000000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`CREATE EXTENSION IF NOT EXISTS "uuid-ossp"`);
    await queryRunner.query(`CREATE TYPE "users_role_enum" AS ENUM ('admin','recepcionista','huesped')`);
    await queryRunner.query(`CREATE TYPE "rooms_estado_enum" AS ENUM ('disponible','ocupada','limpieza','mantenimiento')`);
    await queryRunner.query(`CREATE TYPE "reservations_estado_enum" AS ENUM ('pendiente','confirmada','en_curso','finalizada','cancelada')`);
    await queryRunner.query(`CREATE TABLE "users" ("id" uuid PRIMARY KEY DEFAULT uuid_generate_v4(), "email" varchar NOT NULL UNIQUE, "password" varchar NOT NULL, "nombre" varchar NOT NULL, "role" "users_role_enum" NOT NULL DEFAULT 'huesped', "createdAt" timestamptz NOT NULL DEFAULT now())`);
    await queryRunner.query(`CREATE TABLE "room_types" ("id" uuid PRIMARY KEY DEFAULT uuid_generate_v4(), "nombre" varchar NOT NULL, "descripcion" text NOT NULL, "capacidad" integer NOT NULL, "tarifaBase" numeric(10,2) NOT NULL)`);
    await queryRunner.query(`CREATE TABLE "rooms" ("id" uuid PRIMARY KEY DEFAULT uuid_generate_v4(), "numero" varchar NOT NULL UNIQUE, "estado" "rooms_estado_enum" NOT NULL DEFAULT 'disponible', "type_id" uuid NOT NULL REFERENCES "room_types"("id"))`);
    await queryRunner.query(`CREATE TABLE "reservations" ("id" uuid PRIMARY KEY DEFAULT uuid_generate_v4(), "codigo" varchar NOT NULL UNIQUE, "fechaLlegada" date NOT NULL, "fechaSalida" date NOT NULL, "huespedes" integer NOT NULL, "total" numeric(10,2) NOT NULL, "cargoCancelacion" numeric(10,2) NOT NULL DEFAULT 0, "estado" "reservations_estado_enum" NOT NULL DEFAULT 'pendiente', "user_id" uuid NOT NULL REFERENCES "users"("id"), "room_id" uuid NOT NULL REFERENCES "rooms"("id"), "createdAt" timestamptz NOT NULL DEFAULT now())`);
    await queryRunner.query(`CREATE INDEX "IDX_reservations_room_dates" ON "reservations" ("room_id", "fechaLlegada", "fechaSalida")`);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP INDEX IF EXISTS "IDX_reservations_room_dates"`);
    await queryRunner.query(`DROP TABLE IF EXISTS "reservations"`);
    await queryRunner.query(`DROP TABLE IF EXISTS "rooms"`);
    await queryRunner.query(`DROP TABLE IF EXISTS "room_types"`);
    await queryRunner.query(`DROP TABLE IF EXISTS "users"`);
    await queryRunner.query(`DROP TYPE IF EXISTS "reservations_estado_enum"`);
    await queryRunner.query(`DROP TYPE IF EXISTS "rooms_estado_enum"`);
    await queryRunner.query(`DROP TYPE IF EXISTS "users_role_enum"`);
  }
}
