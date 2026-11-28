# Probar los 25 MP3 de electrónica SIN subirlos a Internet

Esta es una **herramienta de demostración local para la laptop**, integrada en MusicAlg Expo Web. No publica canciones ni convierte los registros de referencia en música distribuible.

## Instrucciones en Windows

1. Mantén los 25 MP3 en la carpeta privada que ya creaste, `backend/local-assets/demo-audio/` del proyecto original. Esa carpeta está ignorada por Git y no debe enviarse al servidor público.
2. Inicia el backend habitual con `npm run dev` desde `backend`.
3. Inicia Expo con `npx expo start -c` desde `mobile`, presiona `w` para abrir el navegador.
4. Inicia sesión en MusicAlg como usuario normal. Abre **Explorar > Probar mis MP3 locales en esta laptop**.
5. Pulsa **Elegir carpeta demo-audio**. En Windows navega al proyecto original → **backend → local-assets → demo-audio**; selecciona la carpeta y confirma. El navegador puede pedir permiso para leer sus archivos: se quedan en tu computadora. Como alternativa puedes usar el segundo selector para elegir MP3 individuales.
6. La aplicación consulta las 25 fichas ya guardadas en MongoDB y compara **artista principal + título** contra cada nombre de archivo en la carpeta seleccionada. Debería indicar **25/25** si los nombres se parecen a los de las capturas.
7. Si un archivo no se reconoce, aparece en **Archivos que necesitan revisión**. Selecciona manualmente a qué canción corresponde.
8. En **Tus canciones de electrónica**, pulsa **▶ Escuchar** para probar el audio. El reproductor HTML incluye barra de duración, volumen, pausa y progreso; al finalizar, avanza a la siguiente canción que esté seleccionada.

No hay que ejecutar de nuevo el `seed` ni duplicar canciones.

## Privacidad y funcionamiento

- **Por seguridad, el navegador no puede leer una carpeta del disco automáticamente sin tu permiso**. Solo necesitas seleccionar la carpeta `demo-audio` una vez por sesión.
- El reproductor crea una **URL temporal de tipo `blob:`** con `URL.createObjectURL(file)`. El audio se reproduce desde el dispositivo y **no pasa por Express, MongoDB, Backblaze B2, ni ninguna API de subida**.
- Ninguno de los dos selectores guarda ni envía los archivos. Si Chrome/Edge usa el texto «Cargar archivos», se refiere a dar acceso local al selector; esta implementación no hace ninguna subida de audio.
- Si recargas, cierras la pestaña o regresas después, vuelve a seleccionar los archivos. Esto es intencional.
- La barra inferior y el reproductor global original de MusicAlg siguen dedicados a **grabaciones propias/autorizadas**. La función de MP3 local es una demostración independiente.
- En Android Expo Go se muestra una explicación; el selector de archivos y reproductor local de esta fase son únicamente para navegador en laptop.
- Si la página dice **0/25**, verifica que el backend esté conectado y que existan las 25 fichas en MongoDB.
- Si algún MP3 seleccionado no se puede reproducir, revisa que sea válido y esté en un formato compatible con tu navegador.

## Derechos de autor

Los MP3 vistos en la captura parecen corresponder a canciones comerciales de artistas conocidos. **Tenerlos descargados o hacer un proyecto escolar no concede automáticamente autorización para copiarlos a servidores, ofrecerlos por Internet o distribuirlos a otras personas**.

Por ello:
- **No subas esa carpeta a GitHub ni a Backblaze B2** sin permisos de los titulares.
- Esta opción se limita a reproducir archivos que el usuario seleccione en su propio equipo.
- Para habilitar música comercial en un catálogo compartido o publicado, se necesitarán licencias adecuadas; la app normal sigue reproduciendo las canciones propias autorizadas.

## Verificaciones

```bash
cd ~/Downloads/MusicAlg-Starter/MusicAlg-Starter/mobile
npm run check:local-audio
npx expo start -c
```

La primera orden comprueba coincidencias de nombres de los 25 temas, incluyendo los dos `Alone` de diferentes artistas. GitHub Actions también compila Expo Web y Android. La carpeta seleccionada no queda guardada tras cerrar la página.
