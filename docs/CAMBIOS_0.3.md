# MusicAlg 0.3 — Identidad aqua + negro

Se aplicó el nuevo estilo visual inspirado en la rosa negra a **todas** las pantallas existentes del panel administrativo y de la aplicación móvil.

## Pantallas rediseñadas

**Panel web:** inicio de sesión, Dashboard, Canciones, Géneros, Usuarios, Empleados, Solicitudes y Configuración. Barra de búsqueda funcional dentro de cada sección (Ctrl+K para enfocarla), acciones rápidas, diálogos para editar género/empleado y tablas adaptables. En pantallas pequeñas el menú se desplaza horizontalmente.

**Aplicación móvil:** acceso/registro, Inicio, Buscar, Biblioteca, Perfil, Mis canciones y Reproductor. Barra inferior oscura, mini reproductor entre pantallas, tarjetas y botones aqua. Fondo de rosa negra visible detrás de las cabeceras.

## Actualización segura (NO reemplaces .env)

1. Haz una copia de tu carpeta actual y detén el panel web y la app Expo.
2. Extrae este ZIP en otra carpeta.
3. Copia la carpeta **`admin/src/` completa** y **`admin/public/`** al proyecto actual.
4. Copia **`mobile/src/theme.js`**, **`mobile/src/ui.jsx`**, **`mobile/app/`** y **`mobile/assets/`** al proyecto actual. Para instalar el nuevo `app.json` recuerda que usa modo oscuro (puedes editar la propiedad `userInterfaceStyle` manualmente si ya tienes otros cambios).
5. No copies ni reemplaces **`backend/.env`**, **`admin/.env`**, **`mobile/.env`** ni `node_modules`. En esta actualización no cambian las rutas del backend.
6. Inicia el servidor, panel y Expo como de costumbre.

```powershell
# En la carpeta backend
npm run dev

# En OTRA terminal, dentro de admin
npm run dev

# En otra terminal, dentro de mobile
npx expo install expo-document-picker
npx expo start -c
```

Nota: la app móvil necesita `expo-document-picker` para que funcione la pantalla de subida de audio, igual que la versión 0.2.

## Cambios solo visuales y límites actuales

- Las cifras y listas provienen del backend real, no son inventadas para imitar la maqueta.
- El administrador sigue sin poder agregar canciones, y los usuarios **no pueden eliminarlas**. La seguridad real está en el backend de la versión 0.2.
- La búsqueda del panel filtra el conjunto de registros cargado actualmente por las rutas de administración; el endpoint de canciones devuelve un máximo de 100 registros en esta etapa. Para más de 300 canciones hará falta paginación en una etapa posterior.
- La sección de configuración muestra información de solo lectura: NO guarda ajustes de cuenta.
- El reproductor todavía no tiene cola completa, avance configurable al tocar una posición exacta ni favoritos sincronizados al abrirlo. Se conservan las operaciones originales.
- Antes de publicar: pruebas reales en Android, editor multipista, política de privacidad, eliminación de cuenta, integridad de permisos, audio legalmente distribuible y configuración de Backblaze B2.
- No compartas el archivo `.env`, contraseñas, JWT, ni claves de almacenamiento.
