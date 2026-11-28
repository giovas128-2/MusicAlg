# MusicAlg 0.5 — interfaz adaptable

Este cambio prepara una experiencia negro grafito / verde aqua para el panel de administración (React + Vite) y la app de música (Expo + React Native Web). Mantiene el fondo de rosa negra, los permisos y los datos reales del backend.

## Diseño
- Panel de administración: menú lateral en escritorio, cajón desplegable en teléfono, tarjetas reordenables, tablas con desplazamiento horizontal y formularios más claros.
- Aplicación musical: menú lateral en navegador amplio (a partir de 1000 px), pestañas inferiores para teléfono y contenido con anchura limitada en laptop/desktop.
- Ajuste de la zona segura en Android y de los filtros horizontales de géneros.
- Eliminación del texto JSX suelto de Inicio y reemplazo de ImageBackground obsoleto.

## Cómo actualizar
1. Haz copia de los cambios locales y comprueba git status.
2. Revisa e integra el pull request en GitHub.
3. Desde la carpeta raíz del proyecto: git pull origin main.
4. No borres ni subas ningún archivo .env.

## Iniciar en Windows (en terminales separadas)

Backend:
    cd backend
    npm run dev

Panel:
    cd admin
    npm install
    npm run dev

Expo (teléfono y navegador):
    cd mobile
    npx expo install react-dom react-native-web @expo/metro-runtime
    npx expo install --fix
    npx expo-doctor
    npx expo start -c

Abre la versión web pulsando w; para Android escanea el QR con Expo Go. No uses --force ante conflictos. Después de instalar dependencias web, incluye los cambios de mobile/package.json y mobile/package-lock.json en tu siguiente commit.

## Conexión del servidor

Para teléfono físico, mobile/.env necesita EXPO_PUBLIC_API_URL=http://TU_IP_WIFI:4000/api. Reemplaza TU_IP_WIFI por la IPv4 real del equipo. Para navegador en la misma computadora, si no se define EXPO_PUBLIC_API_URL, la app utiliza http://localhost:4000/api.

El backend debe permitir el origen de la app web: en backend/.env usa CORS_ORIGINS=http://localhost:5173,http://localhost:8081 (conservando otros orígenes válidos) y reinicia el servidor. El puerto predeterminado de Vite es 5173 y el de Expo Web 8081; si cambian, añade el origen correcto.

## Verificaciones recomendadas
- 1440 px: dashboard multicolumna y menú lateral de la app web.
- 1024 px: tarjetas sin desbordamiento, tablas desplazables.
- 768 px: panel administrativo con menú desplegable.
- 390 px: pestañas encima de los botones de Android y géneros en una fila de filtros.
- Verificar registro, Inicio, Buscar, Biblioteca, Perfil, Mis canciones y reproductor.
- Probar con datos reales y con colecciones vacías; no inventar métricas.

Las modificaciones se revisaron en código, pero no se compiló el proyecto completo ni se probó en un dispositivo desde este entorno. Comprueba Expo Doctor, Vite build y la app física antes de publicar.
