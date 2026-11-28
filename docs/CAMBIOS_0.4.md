# MusicAlg 0.4 — Dashboard negro y verde aqua

## ¿Qué se actualizó?

- Fondo casi negro, tarjetas oscuras con contornos aqua y contraste reforzado.
- Conserva la rosa negra tenue en el fondo (`admin/public/rose.jpg`).
- Cuatro indicadores reales: canciones publicadas, usuarios musicales, géneros activos y solicitudes pendientes.
- Gráfica de **reproducciones** o **canciones registradas**, seleccionable entre **6/12 meses**.
- Distribución de canciones publicadas entre géneros, con gráfico de dona y leyenda.
- Objetivo editorial de 25 canciones publicadas por género y progreso del catálogo.
- Últimas canciones registradas, estado de comunidad y bitácora administrativa.
- Atajos a Canciones, Géneros, Usuarios y Empleados; sin opción de subir música desde el administrador.
- Los datos de todas las gráficas se calculan en MongoDB mediante el endpoint `/api/admin/stats`. Si no hay actividad, se muestra un estado vacío (no se simulan gráficas).

## Actualizar el proyecto existente EN WINDOWS

**Importante:** Conserva tu base de datos, cuentas, música y contraseñas. No ejecutes `seed` ni sobrescribas ningún archivo `.env`.

1. Detén el backend y el panel con `Ctrl+C`.
2. Haz una copia de seguridad del proyecto actual.
3. Descomprime el ZIP nuevo en una **carpeta diferente**.
4. Copia estos **TRES archivos** del ZIP a tu proyecto, reemplazando los anteriores:
   - `admin/src/main.jsx`
   - `admin/src/styles.css`
   - `backend/src/server.js`
5. NO reemplaces los archivos `backend/.env`, `admin/.env`, `mobile/.env`, ni los directorios `node_modules`.
6. Inicia el backend en la carpeta `backend` con `npm run dev`.
7. Inicia el panel en otra terminal dentro de `admin` con `npm run dev`.
8. Abre el panel que indica Vite. Si tienes el panel abierto, pulsa `Ctrl+F5`.

**No necesitas instalar librerías nuevas** para esta actualización. El dashboard usa HTML/CSS, React y el backend que ya tenías.

### Comprobar

- Comprueba primero que `http://localhost:4000/api/health` responde con `ok: true`.
- Inicia sesión como superadmin y abre `Dashboard`.
- Las cifras deben coincidir con lo que realmente tienes guardado. Si todavía no hay canciones, la sección gráfica mostrará un mensaje en vez de datos de prueba.
- Cambia **Reproducciones / Canciones registradas** y **6 / 12 meses** y revisa la gráfica.
- Navega a **Géneros** para crear o editar alguno (no se ha alterado su API).

## Endpoints y datos

`GET /api/admin/stats` (JWT con `stats:view`) devuelve: `usuarios`, `canciones`, `pendientes`, `generos`, `bloqueados`, `empleados`, `reproducciones`, `playlists`, `favoritos`, `timeline`, `porGenero`, `recientes` y `actividad`.

- `usuarios` cuenta cuentas normales (`rol=usuario`) y no incluye al administrador.
- `reproducciones` cuenta eventos en `historial` (no audiencia única).
- `registradas` agrupa documentos de canciones por fecha de creación, **no** por aprobación.
- `porGenero` cuenta canciones **publicadas** en géneros activos.
- `recientes` muestra las últimas seis canciones registradas, de cualquier estado.
- `actividad` muestra las últimas cinco operaciones de la bitácora administrativa.
- Se agrupa por mes UTC. Los filtros de 6/12 meses se aplican en el navegador, a una serie de 12 meses.

## Límites actuales

- El endpoint de listado `/api/admin/songs` sigue devolviendo hasta 100 canciones por solicitud. La gráfica, en cambio, contabiliza **todos** los registros. Habrá que implementar paginación antes de administrar miles de canciones.
- No se inventan estadísticas ni se cargan audios.
- La versión móvil conserva el diseño aqua 0.3 sin cambios de esta entrega.
- No se ha realizado una prueba integrada contra **tu** MongoDB porque no se dispone de tus credenciales, ni deben compartirse.
