# MusicAlg: perfil panorámico de artista (estilo Spotify, con identidad propia)

Esta entrega adapta a las pantallas reales el diseño que aprobaste en las imágenes de referencia. El perfil de cada artista usa sus datos de **MongoDB**, la fotografía, el logo y las portadas almacenadas localmente en la laptop, sin modificar el catálogo ni publicar los 25 MP3 comerciales.

## Qué cambia en la laptop

- **Encabezado panorámico** en tonos negros, verdes aqua y neón: fotografía del artista grande a la derecha, nombre, biografía, país y estilos a la izquierda. En móvil el encabezado es vertical.
- **Foto y logo**: si existe el PNG del logo, los controles cambian la imagen principal entre foto y logo. Si no existe, se mantiene la fotografía sin mostrar un botón roto.
- **Navegación de escritorio**: menú lateral de Inicio, Explorar, Mi biblioteca, Favoritos, Mis canciones y Mi perfil. Buscador superior funcional enlazado a Explorar.
- **Pestañas reales**: Resumen, Canciones, Álbumes, Relacionados y Acerca de. Resumen agrupa canciones, discografía con portadas y sugerencias de otros artistas registrados. Las demás pestañas muestran su sección completa.
- **Canciones**: abren su ficha y QR, y tienen ▶ cuando la carpeta de MP3 local está seleccionada. La música sigue sonando en la barra inferior existente.
- **Álbumes**: las portadas llevan al detalle real de cada álbum, EP o sencillo.
- **Relacionados**: enlaces a otros perfiles de artistas que ya están en MusicAlg, sin inventar perfiles externos.
- **Seguir**: botón y corazón interactivos, sincronizados con MongoDB para el usuario que ha iniciado sesión. El estado persiste tras cerrar sesión. Los artistas seguidos se muestran en **Mi biblioteca → Artistas**.
- No se muestran números ficticios de oyentes mensuales, seguidores, verificaciones oficiales ni estadísticas de reproducción.

## Fotos necesarias

**No necesitas mandar imágenes adicionales:** la actualización aprovecha exactamente tus fotos, logos y portadas ya instalados:

```text
backend/local-assets/artists/alan-walker.png
backend/local-assets/logos/alan-walker.png
backend/local-assets/albums/alan-walker-faded-single.png
```

Los otros nueve artistas siguen el mismo patrón. No se han copiado las fotos, logos ni MP3 a GitHub.

Si más adelante decides mejorar el fondo de algún artista, podrás reemplazar su fotografía PNG de perfil existente conservando el mismo nombre de archivo. **No es necesario ahora**.

## Activación

Desde Git Bash en tu proyecto original:

```bash
cd ~/Downloads/MusicAlg-Starter/MusicAlg-Starter
git status
```

Si aparece `working tree clean`:

```bash
git pull --ff-only origin main
```

Si tienes archivos modificados, respáldalos primero; no uses `reset --hard`.

Reinicia el backend:

```bash
cd ~/Downloads/MusicAlg-Starter/MusicAlg-Starter/backend
npm run dev
```

Reinicia Expo en otra terminal:

```bash
cd ~/Downloads/MusicAlg-Starter/MusicAlg-Starter/mobile
npx expo start -c
```

Presiona **w**, abre **Explorar → Artistas → Alan Walker**, y comprueba:

1. Fotografía panorámica y logo (si los logos ya están instalados).
2. Pestañas Resumen / Canciones / Álbumes / Relacionados / Acerca de.
3. Botón **Seguir** y corazón: pulsa Seguir, cambia a Mi biblioteca → Artistas y comprueba que Alan Walker aparece.
4. Abre un álbum y vuelve; la navegación no debe interrumpir el audio local.
5. Selecciona la carpeta `demo-audio` en Explorar y pulsa ▶ desde el perfil.
6. Prueba otro artista para verificar que se reutiliza el diseño con sus propias fotos y lanzamientos.

## Licencias y despliegue

- Las fotografías de artistas y logotipos aportados siguen siendo material de sus titulares; esta interfaz no los incorpora al repositorio público.
- Los MP3 comerciales permanecen en la laptop y **no** se suben a alwaysdata, B2 ni GitHub.
- El sistema de seguimiento (MongoDB) guarda únicamente la relación usuario ↔ artista, no audios ni imágenes.
- El proyecto escolar puede publicarse más adelante con metadatos, arte original y material para el cual se tengan los permisos necesarios.

## Limitaciones

- Esta fase usa las fotografías de perfil como fondo panorámico; no se necesitan banners nuevos, aunque pueden agregarse posteriormente.
- La versión de celular mantiene la disposición responsive pero el pendiente conocido de imágenes desde Expo Go dependerá de la conexión local del dispositivo.
- El nuevo botón Seguir necesita el backend actualizado junto con Expo.
- La reproducción de canciones comerciales conectadas en la laptop es una demostración local, no una publicación de audio.
