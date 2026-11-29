# MusicAlg — Logos y perfiles interactivos de artistas

Esta entrega amplía los perfiles escolares de **Alan Walker, Avicii, Calvin Harris, Daft Punk, David Guetta, Marshmello, Martin Garrix, Swedish House Mafia, Tiësto y Zedd**.

## Qué cambia en la aplicación

- **Explorar → Artistas:** cada tarjeta muestra la foto y un distintivo con el logo; toda la tarjeta abre el perfil.
- **Perfil del artista:** el usuario puede pulsar la imagen principal para **alternar foto y logo**, usar los controles **Foto / Logo**, abrir las pestañas **Canciones**, **Discografía** y **Acerca de**, y consultar los estilos y la biografía.
- **Reproducción:** con los MP3 locales conectados, el perfil muestra **Reproducir artista** y **Aleatorio**; desde Canciones se usa ▶ y sigue funcionando el reproductor flotante.
- **Discografía:** cada portada abre la pantalla del lanzamiento correspondiente.
- **Álbumes y fichas de canciones:** el logo del artista es un acceso al perfil; aparece junto a la fotografía donde corresponda.
- **Administrador → Artistas:** muestra foto y logo y permite abrir el perfil. El editor previo de biografías se conserva.

## Instalar los 10 logos en Windows

1. Descarga el ZIP **MusicAlg-Logos-Artistas-Electronica.zip** entregado en esta conversación.
2. Abre el ZIP en Windows. Extrae su contenido a la **raíz del proyecto original**, donde existen las carpetas `backend` y `mobile`: `C:\\Users\\Giovas128\\Downloads\\MusicAlg-Starter\\MusicAlg-Starter`.
3. Confirma que exista `backend/local-assets/logos/alan-walker.png`, y los archivos equivalentes para los demás artistas.
4. No borres las fotos anteriores en `backend/local-assets/artists/` ni las portadas en `backend/local-assets/albums/`.
5. Mantén esos archivos fuera de GitHub. `backend/local-assets/` ya está ignorado por `.gitignore`.

Los diez nombres de archivo son: `alan-walker.png`, `avicii.png`, `calvin-harris.png`, `daft-punk.png`, `david-guetta.png`, `marshmello.png`, `martin-garrix.png`, `swedish-house-mafia.png`, `tiesto.png` y `zedd.png`.

## Activación

```bash
cd ~/Downloads/MusicAlg-Starter/MusicAlg-Starter
git status
git pull --ff-only origin main
```

**Importante:** hacer `git pull` solo si el directorio de trabajo está limpio. Si hay cambios locales, hacer respaldo antes; no usar `git reset --hard` ni borrar los stashes previos.

Reinicia el backend con `npm run dev` desde `backend`, y Expo con `npx expo start -c` desde `mobile`. Presiona `w` para la laptop, recarga el navegador y entra a **Explorar → Artistas**.

Una vez cargado el ZIP, `GET /api/artists` y `GET /api/artists/:id` incluyen `logoUrl` para aquellos artistas cuyo archivo exista. Los logos se sirven en `/api/artist-logos/:slug.png`; no hay cambios en MongoDB ni necesidad de ejecutar de nuevo el seed de canciones.

Si falta un logo, MusicAlg sigue mostrando la fotografía y permite navegar por las pestañas sin errores. La opción de cambiar entre foto y logo aparece solamente cuando el logo está instalado.

## Privacidad, alcance y publicación

Las imágenes de los logos fueron aportadas por el usuario para un **prototipo escolar**. Los archivos se conservan localmente y no se suben automáticamente a GitHub, Backblaze B2 ni alwaysdata. Si después se publica el proyecto, se deben revisar los permisos de marcas, logotipos, fotografías y grabaciones comerciales; el carácter escolar no concede automáticamente autorización de distribución.

Los MP3 comerciales se mantienen en la modalidad de prueba local de la laptop, sin una ruta pública de streaming.

## Prueba manual de aceptación

1. En la laptop, abre **Explorar → Artistas**. Deben aparecer las fotos, logos y nombres de los diez artistas.
2. Pulsa Alan Walker y cambia de **Foto** a **Logo** y viceversa. El encabezado debe actualizarse sin navegar fuera del perfil.
3. Cambia entre **Canciones**, **Discografía** y **Acerca de**, abre un álbum y regresa.
4. Con la carpeta `demo-audio` seleccionada, pulsa ▶ en una canción y prueba **Aleatorio**. La barra inferior de MusicAlg debe mantenerse.
5. Comprueba que el logo de un álbum o una ficha abre el perfil correspondiente. En administrador, confirma que las imágenes se muestran junto a los datos editables.
