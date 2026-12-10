**⬇️ Descargar el instalador para Windows: [StreamFlix-instalador.exe](https://github.com/nasa-cell/streamflix/releases/latest/download/StreamFlix-instalador.exe)** · **🌐 Usar en internet: [streamflix-soxk.onrender.com](https://streamflix-soxk.onrender.com)**

# StreamFlix

Recomendador de películas y series con inteligencia artificial. Tiene 146 títulos de 2025 y 2026, con tráiler y portada, y aprende de las estrellas, los comentarios y lo que ve cada perfil.

## Cómo usarlo

El instalador pregunta primero dónde guardar los datos:

| | ☁️ Nube | 💻 Esta PC |
|---|---|---|
| Qué instala | Nada, solo un ícono que abre la página | StreamFlix con su propio Java (unos 60 MB) |
| Internet | Sí | No hace falta |
| Necesita | — | MySQL 8.4 (gratis) |
| Datos | En internet, se entra desde cualquier equipo | Solo en este equipo |

La versión en internet está en un plan gratis: la primera vez del día puede tardar unos 50 segundos en abrir.

Cuenta de ejemplo: **demo2025** / **Demo2025x**

## Cuentas y contraseña

- Al crear una cuenta, la contraseña lleva de 8 a 20 caracteres, sin espacios, con al menos una letra, un número y un símbolo (por ejemplo `Peli2025!`). Debajo del campo, una lista se pone en verde a medida que se cumple cada regla.
- Si olvidas la contraseña, llega un código de 6 números a tu Gmail (vale 10 minutos).
- Las cuentas creadas antes de esta regla siguen entrando con su contraseña de siempre.

## Panel de administrador

- En «Ingresar» se escribe el usuario **admin** y su contraseña; entra directo a `admin.html`.
- Muestra cuántas cuentas, perfiles, calificaciones y vistas hay, y un buscador con filtros (todos, nuevos de los últimos 7 días, activos y bloqueados).
- De cada cuenta se ve: sus datos (nunca la contraseña), cada perfil con sus gustos, lo que vio, lo que calificó y su lista, y las películas que la IA le recomienda con su portada y las preguntas del árbol de decisión que llevaron a cada una.
- Solo mira: no cambia ni borra nada. Tiene 4 juegos de colores cálidos (Coral, Durazno, Mango y Miel).
- La contraseña del admin se guarda cifrada: en Render en la variable `ADMIN_CLAVE_HASH` y en la PC en `1-codigo/configuracion/admin.properties` (`clave_hash=`), que no se sube. Tras 5 intentos fallidos espera 5 minutos.
- Nadie puede registrarse con el usuario «admin».

## Celular, tablet y PC

La página se adapta a celulares desde 320 px, tablets y pantallas de PC hasta 2560 px, sin cortarse a los costados. En internet, las portadas y el video se cargan desde Cloudinary en un formato más liviano; la versión instalada los trae dentro y funciona sin internet.

## Qué hace la IA

- **Filtrado colaborativo:** busca perfiles con gustos parecidos.
- **Filtrado por contenido:** compara géneros, tipo y clasificación.
- **Factorización de matrices y árbol de decisión:** predicen cuántas estrellas le darías a cada título.
- **Análisis de comentarios:** lee si un comentario es positivo o negativo.
- **Aprendizaje continuo:** con cada calificación nueva se vuelve a medir y mejora.

## Carpetas

- `1-codigo/java`: servidor en Java 17, sin frameworks.
- `1-codigo/web`: la página (HTML, CSS, JS, portadas y video de entrada).
- `2-base-de-datos`: tablas y datos de ejemplo para MySQL; `nube-postgres` tiene lo mismo para PostgreSQL.
- `3-pruebas/resultados`: resultados de las pruebas de la IA.

## Abrir desde el código

1. Instala Java 17 y MySQL 8.4.
2. Copia `1-codigo/configuracion/conexion.ejemplo.properties` como `conexion.properties` y pon tu contraseña de MySQL.
3. Doble clic en `iniciar.bat`. La base se crea con `2-base-de-datos/1-crear-tablas.sql` y `2-datos-ejemplo.sql` en MySQL Workbench.

## Créditos

Animación de la entrada: pixiv VRoid Project. Música: CHILL FRAME TOKYO. Portadas y tráileres pertenecen a sus estudios; se usan solo como muestra en un trabajo educativo.
