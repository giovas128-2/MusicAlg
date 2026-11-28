# Estado de implementación: MusicAlg 0.1.0

## Implementado en código

- Backend Node.js / Express con validaciones y JWT.
- Modelo Mongoose para 15 colecciones.
- Seed de 9 géneros + primer superadmin.
- Reglas de permisos por empleado; eliminación lógica exclusiva para personal autorizado.
- Registro/login público que nunca elige rol privilegiado.
- Backend con Backblaze B2 privado y enlaces de audio firmados.
- API de búsqueda, géneros, reproducción, favoritos y playlists.
- API de solicitudes musicales y aprobación administrativa.
- Panel React / Vite: inicio de sesión, indicadores, ver/desactivar canciones, bloqueo de usuarios, CRUD lógico de géneros, gestión de empleados y solicitudes.
- App Expo: login/registro, inicio, búsqueda por género, biblioteca, playlist, favoritos, reproductor y perfil.

## Pendiente

- Probar con dependencias instaladas, servicios reales y teléfonos físicos.
- Música autorizada (ningún audio está incluido).
- Portadas en B2 y QR escaneable.
- Editor multipista (la pantalla móvil para subir y editar metadatos de canciones propias ya está creada).
- Control de calidad, manejo de errores extendido, accesibilidad, pruebas e2e, métricas válidas de escucha.
- Supresión real de cuentas y portal web de solicitud de baja.
- Sitio público, dominios, HTTPS y publicación Google Play.

## Validación efectuada al generar la entrega

Se validó la sintaxis de archivos JS backend con `node --check` y los JSON con `python json.loads`. No se pudo ejecutar `npm install`, `vite build` ni `expo start` en este entorno por falta de acceso al registro npm. Tampoco se probaron conexiones reales a MongoDB/B2, ya que requieren credenciales del usuario.
