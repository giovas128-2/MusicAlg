# MusicAlg: publicación en Google Play

## Estado de esta entrega

**No es publicable todavía.** Es un starter de desarrollo. Se debe terminar el producto, asegurar el contenido/licencias, desplegar el backend y documentar el tratamiento de datos antes de publicarlo.

## Hoja de ruta de lanzamiento

1. Completar y probar autenticación, permisos, reproducción, uploads, moderación, editor de música y QR.
2. Obtener y documentar derechos para cada canción, portada y material de terceros; establecer proceso de reclamaciones por derechos.
3. Implementar eliminación de cuenta y de datos asociados desde la app **y** desde una URL web pública; definir retención cuando legalmente proceda.
4. Publicar una política de privacidad accesible desde la app y Google Play, además de completar **Data safety** y las declaraciones de contenido.
5. Proteger el backend con dominio + HTTPS, secretos en entorno seguro, CORS restringido, límites de subida, medidas antiabuso y respaldo de Atlas/B2.
6. Configurar dominio propio y app links para los QR. Ajustar `PUBLIC_APP_URL` y el paquete Android **único** que sustituya `com.example.musicalg`.
7. Preparar icono, capturas reales, descripción, contactos de soporte y clasificación por edades.
8. Probar en dispositivos reales, red lenta, interrupciones, cierre/reapertura y audio en segundo plano.
9. Crear cuenta Google Play Console; actualmente registra un **pago único de 25 USD**.
10. Si la cuenta es personal y nueva, consultar requisitos de prueba cerrada: actualmente al menos **12 testers inscritos 14 días continuos** para solicitar acceso a producción.
11. Generar build AAB firmado y enviar por Google Play Console; para el primer envío se recomienda seguir el procedimiento manual de Google/Expo.

## Comandos previstos cuando esté lista

En `mobile/`:

```powershell
npx eas-cli@latest login
npx eas-cli@latest build:configure
npx eas-cli@latest build --platform android --profile production
```

La primera subida a Play Console puede requerir configuración manual. No ejecutes publicación antes de completar el checklist.

## Referencias oficiales consultadas

- Expo Build: https://docs.expo.dev/build/setup/
- Subida inicial a Google Play: https://docs.expo.dev/submit/android-manual/
- Play Console: https://support.google.com/googleplay/android-developer/answer/6112435
- Prueba cerrada: https://support.google.com/googleplay/android-developer/answer/14151465
- Política de privacidad / borrado de cuentas: https://support.google.com/googleplay/android-developer/answer/18265346
- Datos y seguridad: https://support.google.com/googleplay/android-developer/answer/10144311
