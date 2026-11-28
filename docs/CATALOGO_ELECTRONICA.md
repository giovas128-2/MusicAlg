# Catálogo de electrónica — primer lote (MusicAlg)

## Objetivo y alcance legal

MusicAlg puede registrar títulos, artistas y datos de canciones conocidas **sin copiar sus grabaciones**. El audio y las portadas de terceros **no se descargan ni distribuyen** en esta etapa. Las fichas quedan separadas de la colección `canciones`, que contiene solo grabaciones que hayan pasado por la ruta de subida y revisión con autorización.

La aplicación NO presenta estas fichas como música reproducible. Las portadas son ilustraciones genéricas de MusicAlg, no copias de las originales.

## Catálogo escolar: 25 canciones y diez artistas

| # | Artista | Canción | Estado |
|---:|---|---|---|
| 1 | Daft Punk | One More Time | Existente |
| 2 | Avicii | Levels | Existente |
| 3 | Martin Garrix | Animals | Existente |
| 4 | Swedish House Mafia | Don't You Worry Child | Existente |
| 5 | Zedd | Clarity | Existente |
| 6 | Alan Walker | Faded | Existente |
| 7 | David Guetta | Titanium | Existente |
| 8 | Calvin Harris | Summer | Existente |
| 9 | Marshmello | Alone | Existente |
| 10 | Tiësto | The Business | Existente |
| 11 | Alan Walker | Alone | Nueva |
| 12 | Alan Walker | Sing Me to Sleep | Nueva |
| 13 | Avicii | Wake Me Up | Nueva |
| 14 | Avicii | The Nights | Nueva |
| 15 | Calvin Harris | Feel So Close | Nueva |
| 16 | Calvin Harris | This Is What You Came For | Nueva |
| 17 | Daft Punk | Get Lucky | Nueva |
| 18 | Daft Punk | Harder, Better, Faster, Stronger | Nueva |
| 19 | David Guetta | Play Hard | Nueva |
| 20 | David Guetta | When Love Takes Over | Nueva |
| 21 | Marshmello | Happier | Nueva |
| 22 | Martin Garrix | Scared to Be Lonely | Nueva |
| 23 | Martin Garrix | High on Life | Nueva |
| 24 | Swedish House Mafia | Save the World | Nueva |
| 25 | Tiësto | Red Lights | Nueva |

Las diez referencias anteriores mantienen sus identificadores QR. Las quince nuevas reciben códigos `MALG-ELEC-011` a `MALG-ELEC-025`. Los registros son **fichas informativas** y no incluyen audio comercial.

### Fotos de perfil en el proyecto escolar, sin pagar por alojamiento

El ZIP entregado al usuario contiene las diez imágenes aportadas para la práctica. No se subió ninguna fotografía al repositorio público. Descomprímelo en la **raíz del proyecto original**: ya incluye la ruta `backend/local-assets/artists/`.

Archivos requeridos en `backend/local-assets/artists/`:
`alan-walker.png`, `avicii.png`, `calvin-harris.png`, `daft-punk.png`, `david-guetta.png`, `marshmello.png`, `martin-garrix.png`, `swedish-house-mafia.png`, `tiesto.png` y `zedd.png`.

El backend sirve las fotos en `/api/artist-photos/:slug.png` desde la computadora local. No se requiere Backblaze B2 ni pagar cuota de almacenamiento. En Android físico, el teléfono debe conectarse a la misma IP Wi-Fi que usa `EXPO_PUBLIC_API_URL`. Si falta una foto se verá la imagen genérica.

Tras cargar los datos aparecen los diez perfiles en **Explorar > Artistas** y 25 fichas informativas en **Explorar > Electrónica**; se puede abrir cada perfil desde la ficha correspondiente.

**Precaución:** el uso escolar no elimina automáticamente los derechos de autor o imagen. Conserva estas fotos en pruebas locales y no publiques el ZIP ni los archivos originales en GitHub o un sitio público sin autorización.

## Forma más sencilla: desde el panel de administrador

Una vez actualizada la aplicación, inicia sesión como **superadministrador** y abre **Canciones** en el menú lateral. Pulsa **Completar 25 fichas y 10 artistas** y confirma. Esto usa un endpoint protegido de MusicAlg y solo escribe fichas informativas, no audio ni portadas.

El administrador lista esas referencias dentro de **Canciones**, junto a las grabaciones reales, con etiqueta **sin audio**. En **Dashboard > Catálogo por género**, Electrónica muestra el total y el desglose: por ejemplo **25 en total = 0 con audio + 25 fichas informativas**. La métrica **Canciones publicadas** permanece en 0 hasta aprobar grabaciones autorizadas.

Si lo prefieres, también puedes cargar las fichas desde la terminal con el comando siguiente.

## Cómo insertar las 25 referencias y diez perfiles en MongoDB

Desde Git Bash, una vez descargados los cambios de `main` y con `backend/.env` configurado:

```bash
cd ~/Downloads/MusicAlg-Starter/MusicAlg-Starter/backend
npm install
npm run seed:electronica:referencias
```

El comando actualiza las colecciones `referenciasMusicales` y `artistas`. Se puede repetir: no crea duplicados ni sobrescribe fichas existentes; solo completa sus vínculos con artistas. Para consultar:

- `GET /api/referencias/electronica`
- `GET /api/referencias/electronica/:clave`

En el usuario se encuentran en **Buscar/Explorar > Electrónica**, dentro de los resultados del género (no en un acceso separado). La búsqueda por título o artista también encuentra las fichas. Al pulsarlas se abre el detalle informativo, sin botón de reproducción. El código QR se muestra cuando hay una URL pública de MusicAlg configurada.

## QR sin suscripciones

El backend usa el paquete npm `qrcode` instalado localmente, sin servicio de pago externo. Con una URL accesible de MusicAlg en `backend/.env`, por ejemplo:

```dotenv
PUBLIC_APP_URL=https://tu-dominio-de-musicalg.com
```

La ruta `GET /api/referencias/electronica/:clave/qr.png` produce un PNG con un enlace a la ficha informativa `/referencia/:clave`. **No se activa hasta que exista una URL real válida**.

Para las **canciones propias ya publicadas**, `GET /api/songs/:id/qr.png` crea otro PNG que abre `/song/:id`. Este código aparece en la ficha de canción. No contiene el archivo de audio ni evita el inicio de sesión. No pongas `localhost` para compartir QR con otros dispositivos; usa un dominio publicado o una IP LAN para pruebas dentro de la misma red.

## Almacenamiento sin cargo inicial

- MusicAlg ya utiliza **Backblaze B2** para audio propio/autorizado. El plan B2 incluye 10 GB gratuitos de almacenamiento, sujeto a cuotas de transferencia y operaciones. No es un permiso para alojar música comercial.
- **Cloudflare R2** incluye 10 GB-mes de Standard Storage, sin cargos por transferencia de salida y con límites de 1 millón de operaciones Clase A y 10 millones Clase B al mes. La facturación puede comenzar si se exceden esas cuotas.
- Para ahorrar espacio, las imágenes originales o autorizadas deberían optimizarse a WebP/JPEG, y los audios autorizados podrían almacenarse en formatos comprimidos compatibles con el servicio.
- La generación de códigos QR y el almacenamiento de metadatos pueden funcionar sin pagar por API musical. MongoDB Atlas también tiene cuotas según el plan.

Páginas oficiales:
- https://www.backblaze.com/cloud-storage/pricing
- https://developers.cloudflare.com/r2/pricing/

## Derechos necesarios antes de subir material ajeno

Títulos y metadatos no implican permiso de reproducir grabaciones. Cada audio de artistas famosos necesita autorización para distribuir la grabación y la obra musical según los derechos pertinentes. Las fotografías y portadas oficiales también pueden estar protegidas.

La alternativa inmediata es seguir usando las canciones **originales y autorizadas** que los usuarios publican en MusicAlg. Las referencias comerciales solo ofrecen información hasta que haya permisos verificables. No extraer archivos de Spotify, YouTube u otras plataformas para rellenar B2.

## Fases posteriores

1. Completar álbum, año y subgénero con datos contrastados.
2. Permitir portada WebP/JPEG con licencia documentada y validaciones de archivos, usando el mismo almacenamiento privado.
3. Mejorar la ficha pública de las canciones compartidas por QR y la experiencia para visitantes sin sesión.
4. Agregar adjuntos de licencia para audios de terceros solo si el proyecto consigue los derechos correspondientes.
5. Monitorear almacenamiento, operaciones y descarga para evitar cargos inesperados.
