# MusicAlg · interfaz Fresh

Renovación de la interfaz existente: superficies grafito, acentos menta, portadas con colores propios y navegación musical. Se conserva React Native / Expo para Web y Android y el panel opcional React / Vite.

## Cambios visibles

- Inicio con canción destacada que se cambia con controles anterior/siguiente, acceso a favoritos, publicaciones y electrónica, filtros por canciones/álbumes/artistas y carruseles de portadas.
- Acceso con composición original de un vinilo, formulario de mayor contraste y campos legibles.
- Barra lateral y reproductor de escritorio separados en superficies; navegación inferior y minirreproductor en pantallas estrechas.
- Géneros, tarjetas, biblioteca, perfiles, formularios y reproductores comparten la nueva paleta. El catálogo y sus imágenes proceden de las mismas rutas de la API.
- Panel administrativo integrado y panel Vite actualizados. Se mantienen los permisos y formularios existentes.
- Portadas de reserva cuando no hay imagen o su URL falla. Las ilustraciones de reserva se construyen con componentes locales.

## Interacciones

- Favoritos y reproducción dentro de tarjetas no activan la navegación de la tarjeta contenedora.
- Foco visible al navegar por teclado; los controles de carrusel se desactivan en sus extremos.
- Ecualizador y transiciones respetan la preferencia del dispositivo de reducir movimiento.
- Progreso y volumen usan un control de rango nativo en navegador, operable con teclado. En móvil, los gestos consultan callbacks vigentes para evitar usar la duración de una canción anterior.
- Las cuadrículas se calculan con el ancho real del contenido, incluyendo el espacio ocupado por la barra lateral.

## Actualizar una instalación existente

Desde la carpeta del repositorio, con los cambios locales propios guardados o confirmados:

```powershell
git pull --ff-only origin main
cd mobile
npx expo start -c
```

Conserva los archivos `.env` y los MP3 privados. El backend se inicia como habitualmente. Este cambio no agrega dependencias ni requiere migración de base de datos.

Si utilizas el panel Vite independiente, reinicia su servidor de desarrollo o ejecuta `npm run build` en `admin/`.

## Validación

- Exportación Expo Web y Android.
- Compilación del panel Vite.
- Comprobación existente de las 25 correspondencias MP3 y dos casos de error.
- Prueba del control de progreso: callback actualizado al cambiar de pista, cambios de estado desactivado y valor del rango web.
- Revisión de interfaz de escritorio en navegador con API simulada aislada: destacados, filtros, búsqueda, favoritos, reproducción/pausa, creación de playlists y panel integrado.

La revisión visual en tamaño móvil quedó pendiente porque la vista previa dejó de estar disponible al retomar la sesión. La exportación de Android sí se comprobó.

La prueba simulada y sus cuentas, canciones y audio sintético son temporales y no forman parte del repositorio ni sustituyen el catálogo real. No se conectó a MongoDB/B2 de producción ni se generó o instaló un APK en un dispositivo físico.
