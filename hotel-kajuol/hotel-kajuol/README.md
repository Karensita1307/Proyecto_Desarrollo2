# Hotel Kajuol — página web

Proyecto académico · Ingeniería de Sistemas · Universidad del Valle, Sede Tuluá
Equipo: Oliver Arboleda, Karen Lopez, Juan Aguirre.

## Cómo verla
Abre `index.html` en el navegador. No necesita instalación ni servidor.
(Las tipografías se cargan de Google Fonts, así que se necesita internet para verlas.)

## Páginas
| Archivo | Contenido |
|---|---|
| `index.html` | Inicio: fachada con 15 ventanas (una por habitación) que se encienden según las fechas |
| `habitaciones.html` | Catálogo con filtros por fechas, huéspedes, tipo y precio, más detalle de cada tipo |
| `servicios.html` | Un día en Kajuol y servicios incluidos |
| `nosotros.html` | Misión, visión, valores, objetivos y equipo |
| `avances.html` | Mini manual de imagen: wireframes (espacios reservados), colorimetría y tipografía de la marca y de la página |
| `reservar.html` | Reserva con validación, total con recargo de temporada alta, código único, consulta y cancelación |
| `contacto.html` | Formulario con validación y preguntas frecuentes |

## Qué personalizar
- **Colores y tipografías:** variables al inicio de `css/style.css`.
- **Tipos, tarifas y habitaciones:** `js/data.js` (`K.TYPES` y la distribución de pisos).
- **Fotos reales:** las imágenes de las habitaciones son ilustraciones. Para usar fotos, agrega
  `photo: 'img/estandar.jpg'` a cada tipo en `js/data.js` y se mostrará en lugar de la ilustración.
- **Datos de contacto:** teléfono, correo y dirección son de ejemplo (en los `.html` y `build`).
- **Fotos del equipo:** hay un comentario en `nosotros.html` con la línea para reemplazar las iniciales.

## Reglas de negocio implementadas (solo front-end)
- Total = noches × tarifa, con recargo del 20 % por noche en temporada alta (15 dic–15 ene y 15 jun–15 jul).
- Valida fechas (no pasadas, salida posterior, máximo 30 noches), capacidad y solapamiento de reservas.
- Código único `KAJ-XXXXXX`; estados Confirmada, En curso, Finalizada y Cancelada.
- Cancelación sin cargo hasta 48 h antes de la llegada; después se cobra la primera noche.
- La ocupación es de ejemplo y las reservas se guardan en `localStorage`. Para conectar un backend,
  reemplaza las funciones de `js/data.js` por llamadas a la API.

## Avances: cómo agregar los wireframes
Guarda las imágenes en `img/wireframes/` y, en `avances.html`, reemplaza cada
`<div class="wire-slot">...</div>` por `<img src="img/wireframes/inicio.png" alt="Wireframe de Inicio">`
(el comentario sobre cada espacio ya trae la línea lista). Cuando estén todos, cambia la etiqueta
«Pendiente» del submenú de la página por «Listo».
