# MusicAlg API: primera versión

Base: `http://localhost:4000/api` (en producción, HTTPS). Salvo `/health`, `/auth/register`, `/auth/login` y `/genres`, las rutas requieren `Authorization: Bearer <JWT>`.

## Autenticación

| Método | Ruta | Descripción |
|---|---|---|
| POST | `/auth/register` | Crea cuenta con rol `usuario` únicamente |
| POST | `/auth/login` | Devuelve JWT y usuario |
| GET | `/auth/me` | Datos de cuenta |

Registro `POST /auth/register`:

```json
{"nombre":"Persona Demo","correo":"demo@example.org","password":"UnaClaveUnicaSegura"}
```

## Público y móvil

| Método | Ruta | Descripción |
|---|---|---|
| GET | `/genres` | Géneros activos |
| GET | `/songs?q=&generoId=&page=&limit=` | Canciones publicadas |
| GET | `/songs/:id` | Canción publicada |
| GET | `/songs/:id/playback` | URL de B2 privada firmada (5 min) |
| POST | `/songs/:id/played` | Registra petición de reproducción (métrica preliminar) |
| GET | `/me/favorites` | Favoritos |
| PUT | `/me/favorites/:id` | Marcar favorito |
| DELETE | `/me/favorites/:id` | Quitar favorito |
| GET | `/me/playlists` | Playlists propias |
| POST | `/me/playlists` | Crear playlist |
| POST | `/me/playlists/:id/songs/:songId` | Agregar canción |
| POST | `/me/submissions` | Subir canción propia para revisión (multipart) |
| GET | `/me/submissions` | Mis solicitudes |

## Administración

| Método | Ruta | Permiso |
|---|---|---|
| GET | `/admin/stats` | `stats:view` |
| GET | `/admin/songs` | `songs:edit` |
| POST | `/admin/songs` | `songs:create` |
| DELETE | `/admin/songs/:id` | `songs:delete` |
| POST | `/admin/genres` | `genres:manage` |
| GET | `/admin/submissions` | `songs:review` |
| POST | `/admin/submissions/:id/approve` | `songs:review` |
| POST | `/admin/employees` | `employees:manage` y rol `superadmin` |

### Subir una canción

`POST /admin/songs` o `POST /me/submissions` reciben `multipart/form-data`:

- `nombre`: texto
- `artistaNombre`: texto
- `generoId`: ObjectId existente
- `duracion`: segundos, entero positivo
- `tipo`: `cancion | instrumental | remix | en_vivo`
- `clasificacion`: `todo_publico | explicita`
- `licencia`: referencia a licencia/documento de autorización
- `derechosConfirmados`: `true`
- `audio`: archivo MP3 / WAV / M4A / OGG, máximo 25 MB

**Importante:** la ruta de administración puede publicar una canción directamente; la ruta de usuario genera solicitud y estado `pendiente`. Antes de lanzar a producción, exigir prueba documental, antivirus/procesamiento y verificación manual de los derechos.

## Códigos QR

Cada canción obtiene un `qrCodigo` único en la base de datos. El destino web final y la imagen escaneable se implementarán cuando exista un dominio público. Por ahora no se genera PNG/SVG del QR.

## 0.8 · Edición y borrado lógico para administración
Ver `docs/CAMBIOS_0.8_REDISENO.md`. Permisos nuevos: `songs:edit`, `artists:manage`, `albums:manage`.

| Método | Ruta | Permiso |
|---|---|---|
| PATCH | `/api/admin/songs/:id` | `songs:edit` |
| PATCH | `/api/admin/songs/:id/restore` | `songs:delete` |
| GET, POST | `/api/admin/artists` | `artists:manage` (GET también `stats:view`) |
| PATCH, DELETE | `/api/admin/artists/:id` | `artists:manage` |
| PATCH | `/api/admin/artists/:id/restore` | `artists:manage` |
| GET, POST | `/api/admin/albums` | `albums:manage` (GET también `stats:view`) |
| PATCH, DELETE | `/api/admin/albums/:id` | `albums:manage` |
| PATCH | `/api/admin/albums/:id/restore` | `albums:manage` |
