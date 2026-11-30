# Cambios 0.8 · Rediseño Spotify (aqua y negro) + reglas de roles + QR

## Reglas de roles (backend)
| Rol | Qué puede hacer |
|---|---|
| **Usuario (oyente)** | Ver y escuchar el catálogo, favoritos, playlists propias, subir sus canciones (pasan por **aprobación del administrador**), **editar solo las suyas** (al editar una publicada vuelve a revisión). **No puede eliminar** nada. |
| **Administrador / empleado** | Según permisos: ver, **editar** y **eliminar (desactivar) / restaurar** canciones, artistas y álbumes; crear artistas y álbumes. |
| **Superadmin** | Todos los permisos. |

### Permisos nuevos (`Empleado.permisos`)
- `songs:edit` · editar datos de cualquier canción (no el audio ni el propietario).
- `artists:manage` · crear, editar, desactivar y restaurar artistas.
- `albums:manage` · crear, editar, desactivar y restaurar álbumes.
- `songs:delete` sigue desactivando/restaurando canciones. Al restaurar una canción nunca aprobada vuelve a «pendiente» (respeta la revisión).

### Endpoints nuevos o ampliados
- `PATCH /api/admin/songs/:id` (`songs:edit`) · `PATCH /api/admin/songs/:id/restore` (`songs:delete`)
- `GET|POST /api/admin/artists`, `PATCH|DELETE /api/admin/artists/:id`, `PATCH /api/admin/artists/:id/restore` (`artists:manage`)
- `GET|POST /api/admin/albums`, `PATCH|DELETE /api/admin/albums/:id`, `PATCH /api/admin/albums/:id/restore` (`albums:manage`)
- El borrado es **lógico**: artistas → `estado: suspendido`; álbumes → `estado: desactivado` (campo nuevo en `Album`). Los oyentes nunca ven registros desactivados.

## Código QR por canción
- Cada canción recibe `qrCodigo` al crearse y su imagen se sirve en `GET /api/songs/:id/qr.png` (solo canciones publicadas).
- El QR abre `{PUBLIC_APP_URL}/song/{id}`. Ya no existe la ruta inconsistente `/s/{codigo}`.
- Si quien escanea no tiene sesión, entra al login y **regresa a esa canción** automáticamente.
- Configuración en `backend/.env`: `PUBLIC_APP_URL=http://TU_IP:8081` y agrega ese origen a `CORS_ORIGINS`.
- En la app: detalle de canción y «Mis canciones» muestran el QR; en el panel admin hay «Ver QR».

## Rediseño de la app
- **Marco global** (`src/shell.jsx`): barra lateral con Explorar / Tu música / Playlists, buscador superior, menú de cuenta y **reproductor inferior** (aleatorio, anterior, play, siguiente, repetir, progreso, volumen). En móvil: pestañas inferiores + minirreproductor flotante.
- **Sistema de diseño**: `theme.js` (degradados), `icons.jsx` (iconos vectoriales), `design.jsx` (botones, filas, tarjetas con hover, encabezados), `slider.jsx`.
- **Biblioteca en memoria** (`src/library.jsx`): ♥ favorito y «añadir a playlist» desde cualquier lista, con avisos.
- **Configuración estilo Spotify** (`src/settings.jsx`, `app/settings.jsx`): reproducción automática, ocultar contenido explícito, sesión privada y filas compactas (funcionan de verdad; calidad de audio y descargas aparecen como «Próximamente»).
- Pantallas rediseñadas: inicio, explorar, biblioteca, perfil, reproductor, álbum, playlist, canción, favoritos, notificaciones, login, mis canciones, admin y fichas.

## Instalación
```bash
cd mobile
npm install        # agrega expo-linear-gradient y react-native-svg
npx expo start --web
```
No hay migración de base de datos: los álbumes existentes sin `estado` se tratan como activos.
