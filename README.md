# VISIO – Dynamic Island para Windows

**VISIO** es una aplicación de escritorio para Windows 10 y Windows 11 que incorpora una cápsula interactiva, minimalista y flotante tipo *Dynamic Island* en la parte superior central de la pantalla.

## Descarga directa (v1.5.0)

- **Windows 10 / 11 (x64):** [Descargar VISIO-Setup-1.5.0.exe (Instalador personalizado)](https://github.com/LeonYaM/Visio/raw/main/release/VISIO-Setup-1.5.0.exe)
- **Android 13, 14, 15, 16 y Android TV:** [Descargar VISIO-Android-1.5.0.apk (Barra superior + Notch flotante)](https://github.com/LeonYaM/Visio/raw/main/release/VISIO-Android-1.5.0.apk)

## Características Principales

- **Identidad Visual Original**: Logotipo geométrico de dos ojos estilizados en versión identidad (`#438AFF` → `#35D6C5`) y monocromática (`#FFFFFF`), integrado en el Notch, pantalla de inicio, ventana de configuración, barra de tareas, bandeja del sistema e instalador.
- **VISIO Notch (3 estados)**:
  - **Compacto**: Cápsula minimalista con los ojos de VISIO, hora e indicador animado de música/notificaciones.
  - **Expandido**: Vista contextual automática al pasar el cursor, hacer clic o recibir eventos (música, notificaciones, portapapeles, energía/red).
  - **Panel completo**: Acceso rápido a Multimedia, Sistema, Notificaciones y Portapapeles.
- **Reproductor Multimedia**: Integración nativa con **Windows Media Session API (GSMTC)** compatible con Spotify, YouTube Music, Chrome, Edge, Firefox, VLC y otros reproductores, con carátula, controles, progreso y volumen del sistema.
- **Notificaciones Inteligentes**: Integración respetuosa con Windows (`UserNotificationListener`), diferenciación entre alertas importantes y normales, categorías configurables, historial y silencio por aplicación.
- **Información del Sistema**: CPU, RAM, GPU, temperatura ACPI (cuando el sensor está disponible), batería/carga, disco, velocidad de red, estado Wi-Fi/Ethernet, fecha y hora.
- **Portapapeles Inteligente**: Detección automática de texto, enlaces e imágenes con historial, copiado rápido y protección automática de contraseñas, formatos privados de Windows y aplicaciones excluidas.

## Comandos

```powershell
# Instalar dependencias
npm.cmd install

# Compilar (iconos + interfaz + Electron)
npm.cmd run build

# Ejecutar VISIO
npm.cmd start

# Modo desarrollo (Vite + Electron)
npm.cmd run dev

# Generar instalador de Windows (.exe NSIS en español)
npm.cmd run dist:win
```
