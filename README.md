> **Interfaz Fresh:** nueva experiencia visual en Web, Android y administración, con destacados interactivos, carruseles, controles por teclado y superficies grafito/menta. Consulta [los cambios y cómo actualizar](docs/INTERFAZ_FRESH.md).

> **Actualización 0.6 — Acceso unificado:** un solo login en Expo Web y Android. Las cuentas musicales entran al catálogo; empleados, administradores y superadministradores entran al panel integrado, limitado por permisos del servidor. Ya no es necesario iniciar Vite en el puerto 5173 para el uso habitual. Consulta `docs/ACCESO_POR_ROL.md`.

> **Actualización 0.4 (Dashboard de estadísticas):** fondo negro grafito, tarjetas negras con borde verde aqua, gráficas de actividad real de MongoDB, distribución por género, objetivos de catálogo, actividad administrativa y accesos rápidos. Requiere reemplazar el archivo `backend/src/server.js` además de `admin/src/` porque se amplió la respuesta de `/api/admin/stats`. Ver `docs/CAMBIOS_0.4.md`.

> **Actualización 0.3 (diseño aqua y negro):** rediseño visual de todas las pantallas del administrador y la app móvil. Usa la rosa negra que compartiste como fondo. Consulta `docs/CAMBIOS_0.3.md` para actualizar una instalación existente sin perder `.env`.

> **Actualización 0.2 (permisos):** los usuarios crean/editan canciones; el administrador no las sube. Se conservan estas reglas en 0.3.

# MusicAlg 🌊

Base inicial de un sistema musical con app móvil (React Native / Expo), panel de administración (React / Vite), backend (Node.js / Express), MongoDB Atlas y almacenamiento privado en Backblaze B2.

> **Estado:** proyecto inicial para desarrollo local. Se entrega código fuente, pero **no** una aplicación ya publicada ni un catálogo con música comercial. No incluye credenciales, 225 MP3, licencias ni servicios desplegados. Para ejecutarlo hay que instalar dependencias y configurar Atlas/B2.

## 0. Herramientas necesarias

- Node.js 22 o superior (LTS compatible con Expo SDK 58).
- Git y VS Code (recomendados).
- Cuenta de MongoDB Atlas y usuario de la base de datos.
- Cuenta Backblaze B2, bucket privado y **application key** con permisos limitados al bucket.
- Para probar Android: emulador Android o teléfono con versión compatible de Expo Go / development build.

## 1. Preparar el backend

En PowerShell, desde la carpeta MusicAlg-Starter:

```powershell
cd backend
Copy-Item .env.example .env
npm install
```

Edita `backend/.env` y coloca:

- `MONGODB_URI` de tu cluster Atlas.
- `JWT_SECRET`: secreto aleatorio de al menos 32 caracteres. **No lo publiques.**
- `B2_ENDPOINT`, `B2_REGION`, `B2_BUCKET`, `B2_KEY_ID`, `B2_APPLICATION_KEY` de tu bucket privado.
- `BOOTSTRAP_ADMIN_EMAIL` y `BOOTSTRAP_ADMIN_PASSWORD` para crear tu primer superadmin (contraseña de 12+ caracteres).

En Atlas: crea una base de datos y un usuario, autoriza **solamente** las IP desde donde te conectarás. Durante desarrollo usa conexión local o IP de desarrollo; evita abrir a todo Internet para producción.

```powershell
npm run seed
npm run dev
```

Comprueba desde el navegador `http://localhost:4000/api/health` y verifica que responda `{ "ok": true, "proyecto": "MusicAlg" ... }`.

**Importante:** después de ejecutar el seed, **borra** las variables `BOOTSTRAP_ADMIN_*` del `.env`; el seed no vuelve a resetear el superadmin existente.

Si no tienes configurado B2, las pantallas de datos funcionan, pero cualquier carga o reproducción real de audio responderá con un error explícito.

## 2. Un solo acceso: MusicAlg Web y Android

El formulario de inicio de sesión se encuentra en la aplicación Expo. La API valida la contraseña y devuelve el rol y permisos de la cuenta:

- `usuario`: catálogo, Biblioteca, Perfil y Mis canciones.
- `empleado` o `administrador`: panel administrativo con las secciones autorizadas.
- `superadmin`: panel administrativo completo, incluida la gestión de empleados.

La nueva interfaz administrativa funciona dentro de Expo Web y Android, con Dashboard, canciones, géneros, usuarios, empleados y solicitudes. Ya no necesitas abrir `http://localhost:5173`: sólo iniciar el **backend** (4000) y la **app Expo** (normalmente 8081; puede ser 8082).

En `backend/.env` configura los orígenes usados realmente por el navegador, por ejemplo:

```dotenv
CORS_ORIGINS=http://localhost:8081,http://localhost:8082
```

Conserva otros orígenes si los utilizas. Guarda y reinicia el backend después de modificarlo. La carpeta `admin/` con el panel Vite anterior se conserva opcionalmente como respaldo; si deseas ejecutarla deberás autorizar también `http://localhost:5173`.

## 3. App Expo (Web y Android)

En otra terminal:

```powershell
cd mobile
Copy-Item .env.example .env
npm install
npx expo install react-native-web react-dom @expo/metro-runtime expo-asset
npx expo install --fix
npx expo-doctor
npx expo start -c
```

**API desde Android:**

- Emulador Android: `EXPO_PUBLIC_API_URL=http://10.0.2.2:4000/api` (por defecto).
- Teléfono físico: debes sustituir `10.0.2.2` por la **IP local de tu computadora**, p. ej. `http://192.168.1.20:4000/api`, y estar en la misma red. Asegúrate de que el firewall permita el puerto 4000.
- Producción: siempre utiliza `https://` con un dominio público válido.

Desde la app puedes registrarte, iniciar sesión, explorar géneros, buscar canciones, reproducir una canción publicada, marcar favoritos, crear playlists y cerrar sesión.

**Nota de compatibilidad:** no fue posible instalar dependencias desde este entorno al crear el paquete; si el instalador encuentra incompatibilidades, consulta [Expo SDK 58](https://docs.expo.dev/versions/v58.0.0/) y usa el comando `npx expo install --fix` dentro de `mobile`.

## 4. Roles y permisos

- **usuario**: solo accede a catálogo publicado, playlists, favoritos y solicitudes de sus propias obras.
- **empleado / administrador**: sus permisos se consultan en la colección `empleados`; no son automáticos por el nombre del rol.
- **superadmin**: tiene permisos totales. Se crea exclusivamente mediante `npm run seed` con credenciales propias y sólo si no existe.

Permisos administrativos definidos: `songs:delete`, `songs:review`, `genres:manage`, `employees:manage`, `users:manage`, `stats:view`. El backend verifica cada permiso. La publicación de canciones propias pertenece exclusivamente a cuentas `usuario`.

Nadie puede registrarse como admin desde el formulario público. Las canciones **no se borran físicamente**: `DELETE /api/admin/songs/:id` las cambia a `desactivada`.

## 5. Los géneros iniciales

El seed crea estos nueve géneros:

1. Electrónica
2. Rock
3. Indie
4. Clásica
5. Pop
6. Jazz
7. Hip-hop
8. Ambient / Chill
9. Regional mexicano

El objetivo editorial es **25 canciones con derechos por género = 225 iniciales** y crecimiento a más de 300. El seed no fabrica ni descarga archivos protegidos por derechos de autor.

## 6. Seguridad y privacidad

- Las contraseñas se guardan mediante hash bcrypt.
- JWT firmado y expiración de 12 horas.
- Tokens nativos en Expo SecureStore; sesión web de desarrollo en `sessionStorage` (para producción pública se recomiendan cookies HttpOnly + HTTPS).
- Credenciales solo en `.env`, ignorados por Git.
- Bucket B2 **privado**, audios accesibles por URL temporal de 5 minutos.
- El upload verifica MIME y tamaño a nivel básico; antes de producción deben añadirse análisis/validación del contenido real, límites por usuario y limpieza de archivos huérfanos.
- La declaración de derechos **no equivale a una licencia probada**: el administrador deberá comprobarla.

## 7. Lo que aún falta para el producto completo

- Editor multipista/instrumentos/mezcla/exportación de audio (etapa posterior).
- Formulario móvil para subida de archivos y pantalla de solicitudes (el backend inicial ya tiene las rutas).
- QR de canción generado visualmente + universal links/app links definitivos.
- Portadas cargadas a B2, álbumes/artistas editables y CRUD completo de empleados.
- Cola de reproducción, audio en segundo plano, bloqueo, reproducción sin cortes, métricas robustas y pruebas en muchos dispositivos.
- Eliminación de cuenta y todos sus datos, web pública para solicitudes de eliminación, política de privacidad, soporte y moderación.
- Auditoría de licencias, seguridad de despliegue, control de gastos, rate limits de multimedia, backups y monitoreo.

Consulta `docs/PUBLICACION.md` para lo necesario antes de Google Play.

## 8. Estructura

```
MusicAlg-Starter/
├── backend/
│   ├── src/models.js         # modelos Mongoose
│   ├── src/storage.js        # Backblaze B2
│   ├── src/server.js         # API + autenticación + permisos
│   └── scripts/seed.js       # nueve géneros + superadmin
├── admin/
│   └── src/                  # panel React / Vite
├── mobile/
│   ├── app/                  # rutas Expo Router
│   └── src/                  # contexto, peticiones, reproductor
├── docs/
│   ├── PUBLICACION.md
│   └── API.md
└── README.md
```

## 9. Comandos útiles

```powershell
# Backend
cd backend; npm run check

# Panel admin
cd admin; npm run build

# App móvil
cd mobile; npx expo-doctor
```

**Licencia:** código de demostración del proyecto; no contiene archivos musicales ni licencia de derechos de terceros.

