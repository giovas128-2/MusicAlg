# MusicAlg | Portadas y códigos QR (pruebas + Alwaysdata)

## Solución rápida: QR abre "Ruta inexistente" en puerto 4000

Si el celular muestra algo como `http://192.168.1.19:4000/referencia/...` con el mensaje `{"error":"Ruta inexistente."}`, el QR fue generado con la **URL del backend**. La interfaz de Expo corre en **8081**.

En `backend/.env`:
```dotenv
PORT=4000
PUBLIC_APP_URL=http://192.168.1.19:8081
CORS_ORIGINS=http://localhost:8081,http://192.168.1.19:8081
```
En `mobile/.env`:
```dotenv
EXPO_PUBLIC_API_URL=http://192.168.1.19:4000/api
```
Sustituye la IP por la IPv4 actual de tu PC si cambia. Arranca Expo Web en el puerto 8081, abre `http://192.168.1.19:8081` desde el celular conectado a la misma Wi-Fi, reinicia backend para cargar las variables y **vuelve a abrir/generar el QR**. Las capturas de códigos anteriores conservan la dirección equivocada.

El backend ahora rechaza `PUBLIC_APP_URL` que apunte a su propio puerto, en lugar de generar un QR roto. Las fichas `/referencia/...` son **informativas** y pueden reproducir audio demo local solo si el usuario conectó archivos en su laptop; las canciones **publicadas por usuarios** tienen QR que lleva a `/song/ID` con reproductor autenticado.

## 1. Portadas de canciones

- El usuario puede elegir una portada **opcional** JPG, PNG o WEBP, máximo 4 MB, y previsualizarla.
- La publicación sigue enviando el audio (máximo 25 MB), la portada y los datos **en una sola solicitud** `multipart/form-data` a `POST /api/me/submissions`.
- El backend verifica la firma real del archivo de imagen, sube la portada al bucket **privado** de Backblaze B2, guarda su clave en MongoDB y expone una ruta estable `GET /api/songs/:id/cover`.
- La portada se muestra en el catálogo, la ficha y el reproductor. Las canciones anteriores siguen usando la ilustración predeterminada.
- No se requieren cambios de esquema manuales en MongoDB (Mongoose agrega el campo a los documentos nuevos). El usuario confirma sus derechos tanto sobre el audio como sobre la portada.
- El formulario de edición conserva la portada que se subió al crear la canción (no permite reemplazarla de momento).

## 2. ¿Qué hace el QR?

1. El usuario publica una canción.
2. Un administrador la aprueba.
3. `GET /api/songs/:id/qr.png` genera el PNG QR que apunta a `${PUBLIC_APP_URL}/song/:id`.
4. Al escanearlo, la cámara abre **la web del frontend** y Expo Router muestra `mobile/app/song/[id].jsx`.
5. Quien no haya iniciado sesión ve el login y, tras autenticar su cuenta, vuelve a la canción para reproducirla.

Los códigos no se muestran hasta que la canción se publique. La app debe tener una URL pública navegable; el QR que apunta a `localhost` **solo funciona en la máquina donde corre**.

## 3. Probar escaneando en la red local (antes de Alwaysdata)

Con el backend y B2/Atlas ya configurados:

1. En Windows ejecutar `ipconfig` y tomar la IPv4 de la computadora (ejemplo ilustrativo: `192.168.1.20`).
2. En `backend/.env` configurar:
   ```dotenv
   CORS_ORIGINS=http://localhost:8081,http://192.168.1.20:8081
   PUBLIC_APP_URL=http://192.168.1.20:8081
   ```
3. En `mobile/.env` configurar:
   ```dotenv
   EXPO_PUBLIC_API_URL=http://192.168.1.20:4000/api
   ```
4. Reiniciar ambos servidores:
   ```powershell
   # Terminal 1, dentro de backend/
   npm run dev
   # Terminal 2, dentro de mobile/
   npx expo start --web --lan --port 8081
   ```
5. En el celular conectado **a la misma Wi-Fi**, abrir `http://192.168.1.20:8081` y comprobar que carga el sitio. Si no abre, revisar firewall y conectividad.
6. Crear canción con imagen, aprobarla con administrador y abrir su QR. Escanearlo desde la cámara de otro dispositivo o probarlo desde la galería.

**Sustituye la IPv4 de ejemplo por la real.** No publiques puertos locales en Internet solo para probar el QR.

## 4. Desplegar en Alwaysdata

- **Backend**: crear un sitio de tipo Node.js, con el puerto/IP configurados por Alwaysdata; usar HTTPS, MongoDB Atlas, credenciales B2 seguras y `JWT_SECRET` fuera de Git. El bucket continúa privado.
- **Frontend**: exportar Expo Web como SPA (`mobile/app.json` configura `web.output=single`). Comando dentro de `mobile/`: `npx expo export --platform web`. Publicar el contenido de `mobile/dist/` en un sitio **Static files**.
- **Rutas QR**: para que abrir `https://tu-frontend.alwaysdata.net/song/ID` directamente no dé 404, debe entregarse `index.html`. El archivo `mobile/public/.htaccess` configura ese fallback para Apache; confirma que haya quedado en la raíz de `dist/` al exportar y, si no, cópialo manualmente desde `mobile/public/.htaccess`.
- **Variables del backend** (`backend/.env`):
   ```dotenv
   PUBLIC_APP_URL=https://tu-frontend.alwaysdata.net
   CORS_ORIGINS=https://tu-frontend.alwaysdata.net
   ```
- **Variable del frontend** (`mobile/.env`) **antes** de exportar:
   ```dotenv
   EXPO_PUBLIC_API_URL=https://tu-backend.alwaysdata.net/api
   ```
  La URL pública del frontend y la URL de API **son diferentes** si montas sitios separados.
- No dejes URLs `localhost` ni privadas en el build de producción.
- Prueba desde un navegador privado: `https://tu-frontend.alwaysdata.net/song/ID`. Debe cargar el login y retornar a la canción tras iniciar sesión. Después prueba el QR real desde otro teléfono.
- `PUBLIC_APP_URL` puede tener una ruta base (p. ej. `https://dominio.net/musicalg`): la URL QR conserva ese prefijo, pero es preferible montar el SPA en la raíz de su propio subdominio para evitar conflictos de rutas y assets.
- Los QR antiguos generados para `localhost` o IP local no se deben repartir: vuelve a generar/descargar el QR de cada canción después de actualizar `PUBLIC_APP_URL`. El identificador de la canción no cambia.

## 5. Seguridad y límites

- La API limita tamaños a 25 MB (audio) y 4 MB (portada), y acepta JPG/PNG/WEBP con firma verificada; rechaza SVG.
- Las portadas se guardan en B2 privado, pero su ruta de imagen puede consultarse sin iniciar sesión **si se conoce el ID de una canción no desactivada**. La lista pública solo expone canciones aprobadas. Si el proyecto requiere mantener privadas incluso las portadas pendientes, habrá que añadir un flujo autenticado para las imágenes pendientes.
- El audio permanece privado y se reproduce con URLs temporales.
- Tener los derechos de reproducción de una canción no implica tener derechos de su portada.

## Fuentes oficiales

- [Expo: publicar web](https://docs.expo.dev/guides/publishing-websites/)
- [Alwaysdata: agregar un sitio](https://help.alwaysdata.com/en/docs/web-hosting/sites/add-a-site/)
- [Alwaysdata: .htaccess](https://help.alwaysdata.com/en/docs/web-hosting/sites/http-servers/htaccess-file/)
- [Alwaysdata: Node.js](https://help.alwaysdata.com/en/docs/web-hosting/languages/nodejs/configuration/)
