# MusicAlg 0.7 — interfaz musical del usuario

El diseño para **usuarios musicales** se rediseñó para Android (Expo Go) y computadoras (Expo Web), utilizando el tema negro grafito y verde aqua aprobado. El panel administrativo, la autenticación por roles y la API de canciones autorizadas se mantienen.

## Pantallas incluidas

- **Inicio:** bienvenida personalizada, búsqueda rápida, lanzamiento destacado real (o invitación a explorar cuando no hay canciones), novedades, géneros, canciones populares por reproducciones reales, recientes, playlists y álbumes.
- **Buscar:** catálogo de canciones, filtros por género, búsqueda, perfiles de artistas y álbumes.
- **Biblioteca:** playlists propias, favoritos, álbumes disponibles y escuchas recientes.
- **Playlist:** detalles, reproducción y agregar canciones publicadas. No incluye eliminación de canciones de una lista, porque esa operación todavía no existe en el backend.
- **Reproductor:** portada (real o la imagen decorativa predeterminada), pausa/reproducción, cola de canciones, anterior/siguiente, salto de tiempo, favoritos y agregar a playlist.
- **Detalle de canción:** datos reales, reproducir, favorito, agregar a playlist y enlace de artista si está asociado.
- **Artista/Álbum:** perfiles y canciones vinculadas que ya existan en MongoDB; si no existen registros, muestran un mensaje claro. Por ahora la creación administrativa de artistas y álbumes no está implementada.
- **Perfil:** datos de cuenta, enlace a canciones propias, favoritos, notificaciones, preferencias y cierre de sesión.
- **Notificaciones:** eventos de la colección MongoDB `notificaciones` y opción de marcarlos como leídos; no se inventan avisos.
- **Mis canciones:** revisión de estados pendiente/publicada/desactivada, edición de datos y subida de MP3/WAV/M4A/OGG con confirmación de derechos.

## Ejecutar la actualización en el equipo original

Antes de actualizar, entra a la raíz de tu proyecto original en Git Bash, **no** a `MusicAlg-Prueba`:

```bash
cd ~/Downloads/MusicAlg-Starter/MusicAlg-Starter
git status
git pull --ff-only origin main
```

Si `git status` muestra modificaciones locales, NO fuerces el pull: guarda los cambios antes de actualizar. No uses `git reset --hard`.

Luego abre dos terminales:

**Terminal 1:**
```bash
cd ~/Downloads/MusicAlg-Starter/MusicAlg-Starter/backend
npm run dev
```

**Terminal 2:**
```bash
cd ~/Downloads/MusicAlg-Starter/MusicAlg-Starter/mobile
npm install
npx expo-doctor
npx expo start -c
```

Presiona `w` para abrir la interfaz de computadora, o escanea el QR con Expo Go para Android. Se recomienda trabajar con el backend en el puerto 4000 y Expo Web en 8081/8082. El panel de administración también está integrado en Expo; ya no se requiere Vite 5173 para el uso habitual.

Conserva `backend/.env` y `mobile/.env`: **NO los subas a GitHub ni sustituyas tus claves**. El backend debe autorizar el origen real del navegador, por ejemplo:
```dotenv
CORS_ORIGINS=http://localhost:8081,http://localhost:8082
```

En un Android físico conectado por Wi-Fi, `mobile/.env` debe apuntar a la IP de la computadora:
```dotenv
EXPO_PUBLIC_API_URL=http://TU_IP_WIFI:4000/api
```

## Pruebas recomendadas

1. Inicio de sesión con usuario `usuario` y prueba separada con administrador. El segundo debe seguir entrando al dashboard administrativo.
2. Navegar Inicio, Buscar, Biblioteca y Perfil en pantalla angosta y escritorio ancho.
3. Ver resultados vacíos cuando no hay canciones (sin contenido ficticio).
4. Publicar audio de prueba propio con permiso, verificar estado pendiente y aprobarlo desde administración.
5. Reproducir una canción ya aprobada, pausarla, avanzar y marcarla favorita.
6. Crear una playlist, abrirla y añadir una canción.
7. Revisar artistas, álbumes y notificaciones solo si existen datos reales en esas colecciones.
8. Comprobar que el menú inferior no choque con la navegación de Android.
9. Verificar el bundle de Expo Web y Android en GitHub Actions antes de integrar en `main`.

## Pendiente para próximas fases

- Subida de portadas y fotos de artistas (backend y almacenamiento).
- Edición administrativa y asociaciones completas de artistas y álbumes.
- Descargas sin conexión, letras sincronizadas y recomendaciones avanzadas.
- **Evaluación futura de Spotify u otra API**; no se integró todavía contenido externo ni se autoriza distribuir música comercial sin licencias.
- Seguridad para despliegue público: cookies de sesión HttpOnly en navegador, HTTPS, pruebas en dispositivos y auditoría del reproductor.

La interfaz y el backend se cambiaron en esta rama sin acceder a tus credenciales locales ni modificar registros de MongoDB directamente. Las verificaciones automatizadas prueban que el código empaqueta, pero la reproducción real con B2 y el formulario de subida necesitan prueba manual con tus cuentas.
