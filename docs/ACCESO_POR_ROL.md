# MusicAlg — inicio de sesión único por rol

## Experiencia

La aplicación Expo (Android y Web) presenta un único formulario de ingreso.

- usuario: Inicio, Buscar, Biblioteca, Perfil y Mis canciones.
- empleado: panel administrativo con las opciones autorizadas a su cuenta.
- administrador: panel administrativo con sus permisos.
- superadmin: panel administrativo completo.

El rol no se determina por el correo, por palabras del formulario ni por propiedades del navegador. Lo devuelve la API después de validar el usuario en MongoDB. El servidor comprueba los permisos en cada ruta administrativa, incluso si alguien intenta acceder a una URL manualmente.

Al recargar la aplicación, /api/auth/me restaura el rol y los permisos efectivos. El registro público crea solo cuentas usuario. El personal se crea desde el panel por el superadministrador.

## Puertos

- Backend Express: http://localhost:4000
- App Expo Web y Android: la terminal de `npx expo start -c` muestra el puerto web, normalmente http://localhost:8081. Si está ocupado puede utilizar 8082.
- El panel viejo de Vite puede mantenerse como respaldo en admin/, pero NO es necesario arrancarlo: su antiguo puerto 5173 ya no es necesario para iniciar sesión o administrar MusicAlg dentro de Expo.

### backend/.env (local, ignorado por Git)

Conserva MONGODB_URI, JWT_SECRET y credenciales sin cambiarlos. Actualiza SOLO la variable de orígenes para la nueva web:

    CORS_ORIGINS=http://localhost:8081,http://localhost:8082

Reinicia el backend con npm run dev. Si el navegador usa otro puerto, agrégalo exactamente como http://localhost:PUERTO. El archivo .env.example contiene solo el ejemplo; el servidor real lee .env.

### mobile/.env para teléfono físico

    EXPO_PUBLIC_API_URL=http://TU_IP_WIFI:4000/api

Cambia TU_IP_WIFI por la IPv4 LAN de la computadora. El celular y el servidor deben compartir red Wi-Fi. Si la app Web usa este mismo .env, su navegador puede conectarse a esa IP siempre que el servidor acepte la conexión.

## Pasos en Windows (proyecto original)

1. En Git Bash, desde la raíz del proyecto, ejecutar `git status`. Si hay cambios locales, guardarlos antes del pull.
2. Ejecutar `git pull --ff-only origin main` solo cuando el repositorio esté limpio.
3. En otra terminal, abrir backend y arrancar `npm run dev`.
4. Confirmar http://localhost:4000/api/health con ok: true.
5. Dentro de mobile, ejecutar `npm install`, `npx expo-doctor` y `npx expo start -c`.
6. Presionar w para web o usar Expo Go en Android.

## Comprobaciones

- Usuario normal: login abre la biblioteca musical; intentar /admin lo redirige fuera.
- Administrador: login abre /admin, estadísticas y operaciones con sus permisos.
- Empleado: login abre /admin y solo ve secciones con permiso.
- Superadministrador: puede crear empleados y asignar permisos.
- Cerrar sesión devuelve /login.
- Recargar web conserva sesión durante la pestaña y sigue respetando el rol (sessionStorage para desarrollo).
- Bloquear/desactivar una cuenta en backend impide entrar con ella.
- Cualquier intento de usar un endpoint restringido sin permiso debe ser rechazado por el servidor.

## Nota sobre seguridad y validación

El backend usa permisos independientes de la navegación. La sesión Expo Web de desarrollo utiliza sessionStorage; para un despliegue público se recomienda autenticación con cookies HttpOnly, Secure y SameSite y HTTPS. Las cuentas de prueba deben verificar el comportamiento en la computadora y en Android antes de publicar. El cambio no borra la base de datos ni cambia contraseñas.
