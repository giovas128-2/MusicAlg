# MusicAlg — editar artistas y álbumes en computadora

Esta etapa está enfocada en **Expo Web / laptop**. El pendiente de imágenes en Expo Go para Android se deja para una fase posterior.

## Qué puede hacer el administrador

- En **Artistas**: consultar foto, país, estilos y biografía. El superadministrador puede editar la biografía, el país y una lista de hasta seis estilos separados por comas.
- En **Álbumes**: ver las portadas locales ya instaladas, el artista, tipo y año. El superadministrador puede editar título, descripción, año y tipo (Álbum, EP o Sencillo).
- Al editar el **nombre o año de un álbum**, se actualizan también las fichas de referencias musicales relacionadas, pero **no se altera la clave QR, el artista, la portada local ni el audio**.
- Los miembros del equipo con permiso `stats:view` pueden consultar estas secciones, pero **únicamente el rol superadministrador** puede guardarlas.
- Las ediciones afectan la base de datos MongoDB Atlas solo cuando se pulsa **Guardar**. Sin migraciones automáticas ni borrados.

## Prueba en la laptop

1. Con un `git status` limpio, actualiza con `git pull --ff-only origin main`.
2. Inicia `npm run dev` desde `backend`.
3. Inicia `npx expo start -c` desde `mobile`, presiona `w` y entra con una cuenta de superadministrador.
4. Abre **Artistas**; selecciona **Editar** junto a un artista. Cambia una frase de su biografía y pulsa **Guardar perfil**.
5. Pulsa **Ver perfil** y comprueba que se ve el cambio.
6. Abre **Álbumes**; selecciona **Editar** en un lanzamiento de referencia. Cambia su descripción o año y pulsa **Guardar lanzamiento**.
7. Abre **Ver** para comprobar los cambios. Las fichas de canciones vinculadas siguen teniendo estado **Sin audio**.

## Permisos y protección

Las rutas de escritura nuevas son `PATCH /api/admin/artists/:id` y `PATCH /api/admin/albums/:id`. El backend comprueba que quien escribe es `superadmin`, valida los campos con Zod y registra la edición en la bitácora. Los artistas admitidos en esta etapa son los diez del lote escolar y solo los álbumes de origen `referencia` se pueden editar desde esta pantalla.

Las fotos se sirven desde `backend/local-assets/artists/` y las portadas desde `backend/local-assets/albums/` sin necesidad de servicios externos. Las fotografías existentes no se reemplazan ni se suben al repositorio público.

El soporte para gestionar fotografías mediante un formulario y la conexión con Android quedan **pendientes**.

## Compatibilidad

Las rutas y vistas de canciones propias, autorizaciones de audio, roles y login no cambian. La nueva fase solo añade edición controlada de metadatos.
