# MusicAlg — reproducir los MP3 en su lugar como Spotify (solo laptop)

Esta funcionalidad integra los **25 archivos MP3 locales seleccionados** en la experiencia habitual de MusicAlg Expo Web, sin crear un servidor de streaming de grabaciones comerciales.

## Cómo probarlo

1. Guarda tus archivos en la carpeta privada del proyecto que ya creaste: `backend/local-assets/demo-audio/`. No copies estos MP3 a `mobile/assets` ni a `admin/public` ni a una carpeta servida con `express.static`.
2. Desde la carpeta original, ejecuta `git status`. Si está limpio, haz `git pull --ff-only origin main`; respalda cualquier cambio local antes de actualizar.
3. Inicia `npm run dev` dentro de `backend` y `npx expo start -c` dentro de `mobile`; presiona `w` para abrir el navegador.
4. Entra como usuario musical. Abre **Explorar** y utiliza **Seleccionar carpeta backend/local-assets/demo-audio**. En el diálogo de Windows navega a la carpeta y confirma la autorización. El navegador no puede leer libremente el disco sin tu permiso.
5. Cuando el contador indique **25/25**, las canciones ya se podrán reproducir con el botón **▶** desde:
   - **Inicio → Escucha tu electrónica**;
   - **Explorar → Electrónica** y la búsqueda de canciones;
   - **Artistas → perfil → Canciones destacadas** (incluye Reproducir artista);
   - **Álbumes y sencillos → pista**, con acción Reproducir lanzamiento;
   - **Ficha de canción → Reproducir en MusicAlg**.
6. Al pulsar una canción se inicia la reproducción y aparece una **barra flotante persistente** con portada, nombre, artista, anterior, pausa, siguiente y acceso al reproductor completo.
7. El reproductor completo **/player-local** incluye portada, título, artista, álbum, barra de progreso, controles anteriores/siguientes, modo aleatorio, repetición y cola local. Funciona mientras navegas por MusicAlg.
8. La pantalla anterior **Probar mis MP3 locales** se conserva como una segunda ruta para gestionar la carpeta, pero ahora utiliza exactamente el mismo reproductor. No son dos reproducciones distintas.

## Seguridad y compatibilidad

- Los audios se leen como archivos de tu laptop mediante el selector del navegador; se reproducen a partir de URLs temporales `blob:` creadas con `URL.createObjectURL`.
- **No hay API que sirva `backend/local-assets/demo-audio/`**, y la carpeta está excluida del repositorio Git. Los MP3 no se envían a GitHub, Backblaze B2, MongoDB ni a alwaysdata.
- Al cerrar/recargar la página, el navegador olvida el acceso a los archivos y debes volver a seleccionar la carpeta. No se guardan archivos comerciales ni permisos persistentes.
- Las fichas de referencia siguen informativas en el backend, sin archivos de audio comerciales adjuntos ni contadores de reproducciones. El reproductor tradicional de canciones propias/autorizadas mantiene sus funcionalidades originales.
- En **Android**, donde la carpeta local de la laptop no está disponible, las fichas siguen sin audio. Esta función está enfocada en la demostración de laptop.
- Para publicar MusicAlg en alwaysdata se dejará **fuera** la carpeta privada de MP3 comerciales. Solo se incluirá audio con los derechos de distribución que correspondan. Ser escolar no implica automáticamente esos permisos.

## Verificaciones

```bash
cd ~/Downloads/MusicAlg-Starter/MusicAlg-Starter/mobile
npm run check:local-audio
npx expo start -c
```

El primer comando comprueba los nombres del lote escolar; GitHub Actions también verifica exportación Expo Web y Android. La reproducción real se prueba manualmente en tu laptop.
