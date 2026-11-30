# Cómo aplicar el rediseño de MusicAlg

1. Copia el contenido de este .zip sobre tu repositorio respetando las carpetas (sobrescribe los archivos).
2. **Borra** estos dos archivos que ya no se usan (el reproductor local ahora vive en la barra global):
   - `mobile/src/local-audio-dock.jsx`
   - `mobile/src/local-audio-dock.web.jsx`
3. En `mobile/` ejecuta `npm install` (agrega `expo-linear-gradient` y `react-native-svg`) y luego `npx expo start --web`.
4. En `backend/.env` agrega `PUBLIC_APP_URL=http://192.168.1.223:8081` y añade ese mismo origen a `CORS_ORIGINS` (para que funcionen los QR).
5. En `MONGODB_URI` pon el nombre de la base antes del `?`, por ejemplo `.../musicalg?retryWrites=true&w=majority`.

Alternativa con git: `git apply musicalg-rediseno.patch` desde la raíz del repo.
Detalle de los cambios: `docs/CAMBIOS_0.8_REDISENO.md`.
