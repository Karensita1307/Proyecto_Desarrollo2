# Hotel Kajuol --- Sistema de Gestión Hotelera

**Proyecto académico:** Desarrollo de Software II\
**Institución:** Universidad del Valle --- Sede Tuluá

Hotel Kajuol es una aplicación web para la gestión de un establecimiento
hotelero. Permite consultar habitaciones, verificar disponibilidad,
realizar reservas, gestionar usuarios y administrar información mediante
una API.

El proyecto utiliza una arquitectura cliente-servidor compuesta por un
frontend desarrollado con HTML, CSS y JavaScript, un backend construido
con NestJS y una base de datos PostgreSQL alojada en Neon. La
persistencia de datos se gestiona mediante TypeORM, migraciones y datos
semilla.

## 1. Tecnologías utilizadas

  Componente                     Tecnología
  ------------------------------ ----------------------------------
  Frontend                       HTML5, CSS3 y JavaScript
  Backend                        Node.js y NestJS
  Lenguaje del backend           TypeScript
  Base de datos                  PostgreSQL
  Alojamiento de base de datos   Neon
  ORM                            TypeORM
  Autenticación                  JWT
  Cifrado de contraseñas         bcrypt
  Contenedores                   Docker y Docker Compose
  Integración continua           GitHub Actions
  Registro de imágenes           GitHub Container Registry (GHCR)
  Despliegue del backend         Render

## 2. Requisitos previos

Antes de ejecutar el proyecto, es necesario contar con:

-   Node.js 22.22 o superior.
-   npm.
-   Git.
-   Una cuenta en Neon para utilizar PostgreSQL.
-   Docker y Docker Compose (opcional, para ejecutar el proyecto
    mediante contenedores).

## 3. Configuración de la base de datos en Neon

1.  Ingresa a [Neon](https://neon.tech/) y crea un proyecto PostgreSQL.
2.  Desde el panel del proyecto, selecciona **Connect**.
3.  Copia la cadena de conexión para Node.js, incluyendo la
    configuración SSL.
4.  En la carpeta `backend`, copia el archivo `.env.example` y crea un
    archivo `.env`.
5.  Configura las siguientes variables:

  -----------------------------------------------------------------------
  Variable                            Descripción
  ----------------------------------- -----------------------------------
  `DATABASE_URL`                      Cadena de conexión a PostgreSQL en
                                      Neon.

  `JWT_SECRET`                        Clave privada para firmar los
                                      tokens JWT.

  `CORS_ORIGINS`                      Orígenes autorizados para consumir
                                      la API.

  `ADMIN_EMAIL`                       Correo de la cuenta administradora
                                      (opcional).

  `ADMIN_PASSWORD`                    Contraseña de la cuenta
                                      administradora (opcional).

  `RECEPTION_EMAIL`                   Correo de la cuenta de recepción
                                      (opcional).

  `RECEPTION_PASSWORD`                Contraseña de la cuenta de
                                      recepción (opcional).
  -----------------------------------------------------------------------

**Importante:** No se deben publicar archivos `.env`, contraseñas,
claves JWT ni cadenas de conexión. Estos datos deben mantenerse privados
y configurarse mediante variables de entorno.

La estructura de la base de datos se prepara mediante las migraciones y
el mecanismo de inicialización del backend. El proyecto contempla tres
tipos de habitaciones y quince habitaciones iniciales.

## 4. Instalación y ejecución local

### 4.1. Backend

Abre una terminal y ejecuta:

``` bash
cd backend
```

Instala las dependencias:

``` bash
npm ci
```

Configura el archivo `.env` con las credenciales de Neon y el secreto
JWT.

Compila el proyecto:

``` bash
npm run build
```

Inicia el servidor en modo desarrollo:

``` bash
npm run start:dev
```

Cuando la API se encuentre funcionando, estará disponible en:

`http://localhost:3000`

### 4.2. Frontend

El frontend está desarrollado con HTML, CSS y JavaScript, por lo que no
requiere instalar dependencias mediante npm.

Se puede ejecutar utilizando una extensión como Live Server en Visual
Studio Code.

También es posible iniciar un servidor estático con Python:

``` bash
cd frontend
py -m http.server 5500
```

Después, abre en el navegador:

`http://localhost:5500`

La URL del backend se configura en:

`frontend/js/api-config.js`

En desarrollo se utiliza:

`http://localhost:3000`

Para producción debe configurarse la URL HTTPS pública del backend.

## 5. Endpoints principales de la API

La API proporciona los siguientes endpoints:

  ---------------------------------------------------------------------------------------------------------------
  Método                  Ruta                                                            Descripción
  ----------------------- --------------------------------------------------------------- -----------------------
  GET                     `/health`                                                       Comprueba el estado de
                                                                                          la API y la conexión a
                                                                                          la base de datos.

  GET                     `/version`                                                      Consulta la versión y
                                                                                          el commit del proyecto.

  GET                     `/metrics`                                                      Obtiene métricas
                                                                                          básicas del servicio.

  GET                     `/rooms/types`                                                  Consulta los tipos de
                                                                                          habitaciones.

  GET                     `/rooms`                                                        Lista las habitaciones
                                                                                          registradas.

  GET                     `/rooms/:id`                                                    Consulta una habitación
                                                                                          por su identificador.

  GET                     `/rooms/available?in=YYYY-MM-DD&out=YYYY-MM-DD&type=estandar`   Consulta las
                                                                                          habitaciones
                                                                                          disponibles para un
                                                                                          rango de fechas y tipo.

  PATCH                   `/rooms/:id`                                                    Actualiza información
                                                                                          de una habitación.

  POST                    `/auth/register`                                                Registra un huésped.

  POST                    `/auth/login`                                                   Inicia sesión y genera
                                                                                          un token JWT.

  POST                    `/reservations`                                                 Crea una reserva para
                                                                                          la habitación
                                                                                          seleccionada.

  GET                     `/reservations/code/:code`                                      Consulta una reserva
                                                                                          mediante su código.

  PATCH                   `/reservations/code/:code/cancel`                               Cancela una reserva.

  GET                     `/reservations`                                                 Lista las reservas.
                                                                                          Requiere autenticación
                                                                                          y rol autorizado.
  ---------------------------------------------------------------------------------------------------------------

### Validación de disponibilidad y reservas

El sistema verifica que una habitación no tenga reservas confirmadas u
otros estados activos que se crucen con el rango de fechas solicitado.

Para evitar conflictos, el servicio de reservas utiliza:

-   Transacciones de base de datos.
-   Bloqueo pesimista de filas mediante `pessimistic_write`.
-   Validación de fechas superpuestas.
-   Exclusión de reservas canceladas en las consultas de disponibilidad.

La validación se realiza nuevamente en el backend antes de guardar la
reserva, evitando depender únicamente de la información mostrada en el
frontend.

## 6. Ejecución con Docker Compose

El proyecto incluye configuración para ejecutar los servicios mediante
Docker Compose.

1.  Copia el archivo `.env.example` de la raíz y crea un archivo `.env`.
2.  Configura `JWT_SECRET` y las demás variables necesarias.
3.  Configura `DATABASE_URL` según el entorno que deseas utilizar.

Ejecuta:

``` bash
docker compose up --build
```

Servicios y direcciones:

  Servicio           Dirección
  ------------------ -------------------------
  Frontend           `http://localhost:8080`
  Backend            `http://localhost:3000`
  PostgreSQL local   Puerto interno `5432`

Si se configura una URL de Neon, el backend utiliza esa base de datos
externa. Si se deja vacía, se utiliza PostgreSQL local, de acuerdo con
la configuración de Docker Compose.

## 7. Integración continua y despliegue

El proyecto incorpora flujos de trabajo automatizados mediante GitHub
Actions.

### Workflows

  -----------------------------------------------------------------------
  Workflow                            Función
  ----------------------------------- -----------------------------------
  `ci.yml`                            Ejecuta instalación, compilación,
                                      pruebas y lint del backend en los
                                      eventos configurados.

  `deploy.yml`                        Construye y publica la imagen
                                      Docker en GHCR, activa el
                                      despliegue en Render y ejecuta una
                                      comprobación del servicio.

  `release.yml`                       Genera un archivo ZIP y su
                                      correspondiente SHA256SUMS al
                                      publicar etiquetas de versión `v*`.
  -----------------------------------------------------------------------

### Configuración de despliegue

En los secretos de GitHub Actions se deben configurar:

-   `RENDER_DEPLOY_HOOK`
-   `PUBLIC_API_URL`

En las variables de entorno del servicio de Render se deben configurar:

-   `DATABASE_URL`
-   `JWT_SECRET`
-   `CORS_ORIGINS`
-   `APP_VERSION`

El backend debe utilizar la imagen publicada en GitHub Container
Registry.

El frontend debe publicarse como sitio estático y configurarse para
consumir la URL HTTPS pública de la API.

### Recuperación de versiones

El workflow de despliegue permite iniciar una recuperación manual desde:

**GitHub → Actions → Deploy → Run workflow**

Se debe indicar la etiqueta de la imagen anterior mediante el parámetro
`image_tag`.

## 8. Seguridad

El proyecto contempla las siguientes medidas:

-   Las contraseñas se almacenan utilizando bcrypt.
-   Los tokens de autenticación se firman mediante una clave JWT
    privada.
-   Las credenciales de Neon se gestionan mediante variables de entorno.
-   El registro público asigna el rol de huésped y no permite que un
    usuario se registre como administrador.
-   Las cuentas de administración y recepción se configuran mediante
    variables de entorno.
-   Los endpoints administrativos protegidos utilizan autenticación JWT
    y validación de roles.
-   Las reservas se validan en el backend antes de almacenarse.
-   La cancelación contempla un cargo equivalente a una noche cuando
    faltan menos de 48 horas para la llegada.

## 9. Pruebas realizadas

Durante la integración y validación del proyecto se realizaron las
siguientes comprobaciones:

  Prueba                                                   Resultado
  -------------------------------------------------------- -----------
  Conexión del backend con Neon                            Correcta
  Inicialización de tipos y habitaciones                   Correcta
  Consulta de habitaciones desde la API                    Correcta
  Comunicación entre frontend y backend                    Correcta
  Registro de reservas en PostgreSQL                       Correcta
  Consulta de reservas mediante código                     Correcta
  Consulta de disponibilidad por fechas                    Correcta
  Exclusión de habitaciones con reservas superpuestas      Correcta
  Prueba de concurrencia con dos solicitudes simultáneas   Correcta

### Evidencia de concurrencia

Se enviaron dos solicitudes simultáneas para reservar la habitación 103,
con entrada el 15 de diciembre de 2026 y salida el 17 de diciembre de
2026.

Los resultados fueron:

-   Primera solicitud: reserva confirmada con código `KAJ-3A79DB30`.
-   Segunda solicitud: rechazada con código HTTP 400 y el mensaje: «La
    habitación ya está reservada para esas fechas».

Esta prueba permitió comprobar el funcionamiento del bloqueo pesimista y
la validación de conflictos de fechas implementados en el servicio de
reservas.

## 10. Estado y alcance del proyecto

El proyecto cuenta con la conexión funcional entre frontend, backend y
PostgreSQL en Neon. También se ha comprobado el registro de reservas, la
consulta de disponibilidad y la protección frente a solicitudes
concurrentes para una misma habitación y un mismo rango de fechas.

Entre los aspectos que deben completarse o verificarse antes de la
entrega final se encuentran:

-   Implementación y validación de los módulos de dotación y minibar.
-   Generación del PDF de cuenta.
-   Panel administrativo.
-   CRUD completo con las restricciones de acceso por rol.
-   Verificación de la cobertura de ramas exigida.
-   Ejecución de las pruebas unitarias y de integración requeridas.
-   Verificación de los despliegues reales y de las versiones
    publicadas.
-   Comprobación del proceso de recuperación de versiones.

El estado de cada funcionalidad debe actualizarse a medida que se
complete y se compruebe su funcionamiento.