# MusicAlg 0.2 — Roles y CRUD

## Funciones implementadas
- El administrador ya NO puede crear canciones. La ruta `POST /api/admin/songs` se eliminó.
- Los usuarios registrados pueden subir audios propios a revisión y editar metadatos de sus canciones, pero nunca eliminar.
- La edición de una canción publicada la devuelve a revisión.
- El administrador puede desactivar canciones; se conserva el historial.
- Administradores con permiso `users:manage`: consultar, bloquear y desbloquear usuarios.
- Administradores con permiso `genres:manage`: listar, crear, editar, desactivar y reactivar géneros. Si un género tiene canciones activas/pendientes no se permite desactivarlo.
- Administradores con permiso `employees:manage`: consultar personal. Superadmin: crear, editar, cambiar permisos, desactivar y reactivar empleados.
- Dashboard y consulta de canciones actualizados.
- App móvil: pantalla Mis canciones (subir MP3/WAV/M4A/OGG autorizados, ver y editar metadatos).

## Cómo actualizar SIN perder tus datos ni .env

1. **Crea una copia de seguridad** de tu carpeta actual `MusicAlg-Starter`.
2. Extrae el ZIP actualizado en una **carpeta temporal distinta**.
3. Detén el backend y el panel con `Ctrl+C`.
4. Copia estos archivos de la carpeta nueva a la carpeta antigua (reemplazando solo los archivos listados):
   - `backend/src/server.js`
   - `admin/src/main.jsx`
   - `mobile/app/my-music.jsx` (nuevo)
   - `mobile/app/_layout.jsx`
   - `mobile/app/(tabs)/profile.jsx`
5. En `backend` ejecuta `npm run dev`; no necesitas volver a ejecutar `npm run seed`.
6. En `admin` ejecuta `npm run dev` y recarga el navegador (Ctrl+F5).
7. En `mobile` ejecuta `npx expo install expo-document-picker` para instalar la versión compatible con Expo. Después `npx expo start -c`.
8. **No reemplaces ni compartas** tu archivo `backend/.env`; conservará MongoDB, JWT y tus claves B2.

## Importante
- Para subir audios necesitas configurar Backblaze B2 (`B2_*` en el .env del backend); sin eso, la subida devuelve un error 503 controlado.
- No se proporcionan audios comerciales ni licencias. Sube únicamente música propia o autorizada.
- El editor multipista, QR escaneable, recuperación de cuentas, política de privacidad, pruebas finales y publicación en Google Play siguen pendientes.
- Los cambios al backend deben ejecutarse desde el servidor; ocultar un botón no equivale a tener autorización.
- **Restricción real**: los empleados ordinarios aún no pueden editar ni desactivar otros empleados. Se reserva al superadmin por seguridad.
- **Clasificación y edición**: la duración/audio/licencia de una canción no se editan en esta versión; solo nombre, artista, género, tipo y clasificación.

## Rutas nuevas
- `GET /api/me/songs`
- `PATCH /api/me/songs/:id`
- `GET /api/admin/users`
- `PATCH /api/admin/users/:id/status`
- `GET /api/admin/genres`
- `PATCH /api/admin/genres/:id`
- `DELETE /api/admin/genres/:id`
- `PATCH /api/admin/genres/:id/restore`
- `GET /api/admin/employees`
- `PATCH /api/admin/employees/:id`
- `DELETE /api/admin/employees/:id`
