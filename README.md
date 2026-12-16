# Hotel Kajuol — Sistema de Gestión Hotelera

Proyecto final de Desarrollo de Software II, Universidad del Valle, sede Tuluá.

## Plataformas

| Servicio | Uso | Enlace |
|---|---|---|
| **Neon** | Base de datos PostgreSQL | Conexión privada por variable de entorno |
| **Render** | Backend (API NestJS con Docker) | https://proyecto-desarrollo2.onrender.com |
| **Netlify** | Frontend (sitio estático) | https://hotel-kajuol.netlify.app |
| **GitHub Releases** | Versiones publicadas | https://github.com/Karensita1307/Proyecto_Desarrollo2/releases |

## Funcionalidades

- Catálogo de habitaciones por tipo, con capacidad, tarifa y amenidades.
- Consulta de disponibilidad por fechas y tipo.
- Reservas con código único, cálculo del total y recargo de temporada alta.
- Consulta y cancelación de reservas por código.
- Protección contra reservas simultáneas de la misma habitación.
- Autenticación con JWT y control de acceso por rol.
- Migraciones y datos semilla: 3 tipos y 15 habitaciones.
- Endpoints de salud, versión y métricas.
- CI, despliegue continuo, releases y recuperación de versiones.

## Arquitectura

```mermaid
flowchart LR
  U[Navegador] --> F[Frontend en Netlify]
  F -->|HTTPS / JSON| A[API NestJS en Render]
  A --> D[(PostgreSQL en Neon)]
  G[GitHub Actions] -->|imagen Docker| R[GHCR]
  R --> A
  G -->|sitio estático| F
```

- **Frontend:** HTML, CSS y JavaScript. Es un sitio estático, por eso se publica en Netlify: tiene plan gratuito, entrega HTTPS y CDN, y no necesita servidor propio.
- **API:** NestJS y TypeORM, empaquetada con Docker.
- **Base de datos:** PostgreSQL en Neon, con migraciones y datos semilla (3 tipos y 15 habitaciones).

La URL de la API que usa el frontend está en `frontend/js/api-config.js`.

## Ejecución local

Requiere Node.js 22 y una base PostgreSQL.

Crear `backend/.env`:

```
DATABASE_URL=postgresql://usuario:clave@host/base
JWT_SECRET=una-clave-larga
CORS_ORIGINS=http://localhost:5500
```

Opcionales para crear cuentas: `ADMIN_EMAIL`, `ADMIN_PASSWORD`, `RECEPTION_EMAIL`, `RECEPTION_PASSWORD`.

```bash
cd backend
npm ci
npm run start:dev
```

En otra terminal:

```bash
cd frontend
python -m http.server 5500
```

Para usar la API local, cambiar temporalmente la URL de `api-config.js` por `http://localhost:3000`.

`docker compose up --build` levanta los contenedores de la API, PostgreSQL y el frontend.

## API

| Método | Ruta | Acceso |
|---|---|---|
| GET | `/health`, `/version`, `/metrics` | Público |
| POST | `/auth/register`, `/auth/login` | Público |
| GET | `/rooms`, `/rooms/types`, `/rooms/:id`, `/rooms/available?in=&out=&type=` | Público |
| PATCH | `/rooms/:id` (estado) | Administrador o recepcionista |
| POST | `/reservations` | Público |
| GET | `/reservations/code/:code` | Público con código |
| PATCH | `/reservations/code/:code/cancel` | Público con código |
| GET | `/reservations` | Administrador o recepcionista |

## Reglas de reserva

- No se permiten fechas pasadas, exceder la capacidad ni solapar reservas.
- Total por noche según la tarifa, con 20 % de recargo en temporada alta (15 dic–15 ene y 15 jun–15 jul).
- Cancelar con menos de 48 horas cobra una noche.
- La habitación se bloquea en una transacción, así dos solicitudes simultáneas no confirman la misma.

## Pruebas

Desde `backend`:

```bash
npm run lint
npm test -- --coverage   # mínimo 70 % de ramas
npm run test:e2e         # requiere DATABASE_URL de pruebas y JWT_SECRET
```

Las pruebas e2e incluyen la de concurrencia. Usar una base de pruebas, nunca la de producción, porque crean reservas.

## Integración y despliegue

| Workflow | Cuándo corre | Qué hace |
|---|---|---|
| `ci.yml` | Pull request, y desde Deploy y Release | Lint, pruebas, e2e y construcción Docker |
| `deploy.yml` | Push a `main` | CI, imagen en GHCR, API en Render, frontend en Netlify y smoke test |
| `release.yml` | Etiqueta `v*` | ZIP, `SHA256SUMS.txt`, notas e imagen con la versión |
| `rollback.yml` | Manual | Vuelve a desplegar una imagen anterior |

Secretos de GitHub Actions: `RENDER_DEPLOY_HOOK`, `PUBLIC_API_URL`, `NETLIFY_AUTH_TOKEN`, `NETLIFY_SITE_ID`.

Variables en Render: `DATABASE_URL`, `JWT_SECRET`, `CORS_ORIGINS` (debe incluir la URL de Netlify, sin barra final).

## Releases

Las versiones siguen SemVer (`vMAYOR.MENOR.PARCHE`). Al subir una etiqueta `v*`, `release.yml` ejecuta el CI y publica en GitHub Releases:

- El código en `hotel-kajuol-vX.Y.Z.zip`.
- La verificación de integridad en `SHA256SUMS.txt`.
- Las notas tomadas de `CHANGELOG.md`.
- La imagen Docker etiquetada con la versión en GHCR.

Para publicar una versión:

1. Crear una rama y abrir un PR revisado por otro integrante.
2. Subir la versión en `backend/package.json` y describirla en `CHANGELOG.md`.
3. Unir a `main` y esperar que Deploy termine bien.
4. Etiquetar:

```bash
git checkout main
git pull
git tag -a vX.Y.Z -m "Release vX.Y.Z"
git push origin vX.Y.Z
```