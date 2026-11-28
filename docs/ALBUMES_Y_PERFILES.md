# MusicAlg escolar: álbumes, portadas originales y perfiles mejorados

## Qué contiene esta actualización

- Las **25 fichas electrónicas existentes** quedan relacionadas con **22 lanzamientos** (álbumes, EPs y sencillos reales). Los códigos QR anteriores se conservan.
- Los diez artistas conservan sus fotos de perfil locales y reciben una descripción breve, país y etiquetas de estilos cuando esos campos estaban vacíos. **No se sobrescriben biografías personalizadas.**
- Pantalla **Explorar > Artistas > Perfil**: foto, datos biográficos, métricas reales, discografía con portadas, fichas de canciones y cualquier audio propio autorizado si lo hubiera.
- Pantalla **Explorar > Álbumes**: se muestran portadas y datos de año/tipo/autor. Dentro de cada álbum se puede consultar su lista de canciones.
- Pantalla **Administrador > Álbumes**: vista previa del catálogo con un botón para completar los registros desde MongoDB.
- Portadas **originales de MusicAlg**, no copias de carátulas oficiales. En todas aparece la indicación `ILUSTRACIÓN NO OFICIAL`.
- No se crea audio ni se permite reproducir fichas de referencia por error. Los álbumes que contengan música propia publicada conservan su botón de reproducción.

## Instalar las 22 portadas sin pagar alojamiento

1. En esta conversación, descarga el archivo **MusicAlg-Portadas-Electronica.zip**.
2. Abre el ZIP y extrae su contenido en el directorio raíz **MusicAlg-Starter/MusicAlg-Starter**, NO dentro de `mobile`.
3. Comprueba que existe `backend/local-assets/albums/daft-punk-discovery.png` y los otros 21 archivos `.png`.
4. Mantén tu paquete anterior de fotos de artistas en `backend/local-assets/artists/`.
5. La carpeta `backend/local-assets/` está ignorada por Git: no se manda al repositorio público. El backend envía las portadas por `/api/album-covers/:slug.png`, usando la IP adecuada para el navegador y Android.

Si falta alguna portada, MusicAlg utiliza un diseño genérico y la navegación sigue funcionando. Puedes sustituir un archivo `.png` por una portada propia autorizada manteniendo el mismo nombre. No necesitas Cloudinary, Spotify ni Backblaze B2 para estas imágenes locales.

## Actualizar el código y la base de datos

En Git Bash, desde el **repositorio original**:

```bash
cd ~/Downloads/MusicAlg-Starter/MusicAlg-Starter
git status
git pull --ff-only origin main
```

**Solo ejecuta el `pull` si el directorio está limpio.** Si `git status` muestra archivos modificados, respáldalos antes; no uses `git reset --hard` ni elimines stashes antiguos.

Con el backend y Expo reiniciados, inicia sesión como **superadministrador**, abre **Álbumes** y pulsa **Completar 22 lanzamientos y perfiles**. La operación es idempotente: conserva datos previos, crea únicamente registros nuevos y relaciona canciones con álbumes sin cambiar archivos de audio ni el estado de publicación.

Alternativa con la terminal (dentro de la carpeta `backend`):

```bash
npm run seed:electronica:referencias
```

La operación actúa sobre `artistas`, `albumes` y `referenciasMusicales`. No requiere migraciones destructivas ni claves nuevas.

## Ejemplos de lanzamientos registrados

| Artista | Lanzamiento | Tipo | Ejemplos de canciones asociadas |
|---|---|---|---|
| Daft Punk | Discovery | Álbum · 2001 | One More Time; Harder, Better, Faster, Stronger |
| Daft Punk | Random Access Memories | Álbum · 2013 | Get Lucky |
| Avicii | True | Álbum · 2013 | Wake Me Up |
| Avicii | The Days / Nights | EP · 2014 | The Nights |
| Calvin Harris | 18 Months | Álbum · 2012 | Feel So Close |
| Calvin Harris | Motion | Álbum · 2014 | Summer |
| David Guetta | Nothing but the Beat 2.0 | Álbum · 2012 | Titanium; Play Hard |
| Swedish House Mafia | Until Now | Álbum · 2012 | Don't You Worry Child; Save the World |
| Tiësto | Drive | Álbum · 2023 | The Business |
| Tiësto | A Town Called Paradise | Álbum · 2014 | Red Lights |
| Zedd | Clarity | Álbum · 2012 | Clarity |

Los demás lanzamientos corresponden a sencillos como **Faded, Levels, Happier, Alone, Animals, Sing Me to Sleep, Scared to Be Lonely, High on Life** y otros del catálogo. Se conserva la distinción entre lanzamiento original y recopilaciones; esta es una selección de **25 canciones**, no el tracklist completo de cada álbum.

Consultas musicales de referencia:
- https://daftpunk.com/discovery/
- https://daftpunk.com/randomaccessmemories/
- https://music.apple.com/us/album/clarity/1440861402
- https://music.apple.com/us/album/nothing-but-the-beat-2-0/693290088

## Limitaciones conocidas

- Las portadas del ZIP son **arte conceptual de MusicAlg**, no artwork oficial.
- No se descargan ni alojan grabaciones comerciales; en sus fichas permanece **Sin audio**. El hecho de que el trabajo sea escolar no elimina los derechos que puedan corresponder a fotografías o música ajena.
- Los QR necesitan una URL accesible en `PUBLIC_APP_URL` para compartir una ficha fuera de tu equipo.
- La portada visible desde un celular necesita que el teléfono y el backend estén conectados por una dirección IP local accesible. En Android físico, recuerda `EXPO_PUBLIC_API_URL=http://IP_DE_LA_PC:4000/api`.
- No se implementó todavía un cargador de portadas desde el dashboard: para esta versión escolar se copian los `.png` a la carpeta local.

## Pruebas

Se comprueban automáticamente: sintaxis del backend, correspondencia exacta **25 canciones → 22 lanzamientos → 10 artistas**, QR, empaquetado Expo Web y Android. También deben probarse manualmente la carga en MongoDB y las imágenes en un navegador y en Expo Go.
