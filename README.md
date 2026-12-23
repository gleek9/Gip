<p align="center">
  <img src="assets/gip-logo-sm.png" alt="Logo de GIP" width="260" />
</p>

<p align="center">
  <strong>Tus lugares, productos y precios en campo — 100% offline-first.</strong><br />
  Aplicación móvil (Android, preparada para iOS) para que emprendedores registren proveedores, locales, fotos, unidades, etiquetas e historial de precios sin depender de internet.
</p>

<p align="center">
  <img src="https://img.shields.io/badge/Android-arm64--v8a-E85D3F?style=flat-square" alt="Android arm64-v8a" />
  <img src="https://img.shields.io/badge/Expo-SDK%2058-1F1D1A?style=flat-square" alt="Expo SDK 58" />
  <img src="https://img.shields.io/badge/Offline--First-SQLite-15803D?style=flat-square" alt="Offline-First SQLite" />
  <img src="https://img.shields.io/badge/Mapas-MapLibre%20%2B%20OpenFreeMap-5C564E?style=flat-square" alt="MapLibre y OpenFreeMap" />
</p>

---

## Descargar APK (Android)

> Instala el APK directamente en tu teléfono Android (no requiere Expo Go, cuentas ni conexión a servidor).

- **Última versión:** [`releases/GIP-v1.0.0.apk`](releases/GIP-v1.0.0.apk) (**`54.5 MB`**, `arm64-v8a`, compatible con la mayoría de teléfonos Android modernos)

### Cómo instalarla
1. Descarga **`GIP-v1.0.0.apk`** desde tu teléfono Android.
2. Abre el archivo descargado y permite **Instalar apps desconocidas** para tu navegador o explorador de archivos si Android lo solicita.
3. Confirma la instalación y abre **GIP**.

> *Nota:* Esta versión de prueba está firmada con la llave `debug` local para facilitar su instalación directa desde GitHub. Si ya tenías una versión anterior instalada con datos propios y quieres ver los ejemplos iniciales, desinstala la app o borra sus datos antes de abrir la nueva.

---

## Vista previa

| Inicio (claro) | Inicio (oscuro) | Detalle del lugar |
| :---: | :---: | :---: |
| <img src="assets/screenshots/home-claro.png" alt="Inicio en modo claro" width="240" /> | <img src="assets/screenshots/home-oscuro.png" alt="Inicio en modo oscuro" width="240" /> | <img src="assets/screenshots/detalle-lugar.png" alt="Detalle del lugar con productos" width="240" /> |

| Mapa gratuito (MapLibre) | Sección Más | Botón `+` movible (2 s) |
| :---: | :---: | :---: |
| <img src="assets/screenshots/mapa.png" alt="Mapa con pines en Central de Abastos" width="240" /> | <img src="assets/screenshots/mas.png" alt="Sección Más con perfil, Drive y apariencia" width="240" /> | <img src="assets/screenshots/fab-movible.png" alt="Botón + oscurecido con guía para mover izquierda o derecha" width="240" /> |

---

## Características principales

- **100% local y privada:** todos tus registros viven únicamente en tu teléfono (**SQLite** + fotos comprimidas en almacenamiento privado). No hay cuentas, rastreadores ni servidores externos. Incluye una **nota amable de privacidad** descartable en `Inicio` y un resumen fijo en `Más`.
- **Inicio Bento Grid (1 destacado + 2 columnas):** saludo personalizado (`¡Hola!` / `¡Hola, tu nombre!`), buscador en vivo por local, producto o etiqueta, selector pill **Más recientes / Más cercanos** (GPS), local principal a doble ancho arriba y los demás divididos en 2 columnas abajo. Incluye **datos de ejemplo iniciales** con fotos reales (solo se cargan una vez en instalaciones nuevas).
- **Menú inferior translúcido con blur real:** barra flotante estilo *pill* (`expo-blur` con `blurMethod="dimezisBlurViewSdk31Plus"` en Android 12+) que difumina suavemente el contenido que pasa detrás sin perder legibilidad.
- **Botón circular `+` adaptable (zurdos y diestros):** un toque rápido abre la captura al instante; **manteniéndolo presionado 2 segundos**, vibra suavemente, se oscurece, muestra guías punteadas y se arrastra a la izquierda o derecha guardando tu preferencia en SQLite. En `Mapa`, el botón de ubicación y la atribución se espejean automáticamente.
- **Captura rápida (`QuickAddSheet`):** panel deslizable con cámara en vivo opcional, nombre del producto, selector de lugar con sugerencia por GPS y alta rápida, precio + unidad (`pieza`, `kg`, `metro`, `docena`, `caja`, `paquete`, `litro`, `otro`) **recordando tus medidas más usadas**, etiquetas al vuelo sin duplicados y notas.
- **Cambio de precio solo dentro del lugar:** en `Inicio` cada local muestra únicamente su etiqueta de referencia (`Pasillo 4, Local 12`). Al entrar a un local verás el resumen **`Desde tu última actualización:`** (`1 bajó` / `1 subió`), el precio anterior tachado (`Antes $37.00`) y badges verde/rojo con borde suave (`Bajó $15.00` / `Subió $3.00`), además del historial cronológico completo en cada producto.
- **Mapa gratuito sin API key:** **`@maplibre/maplibre-react-native`** con estilos vectoriales **OpenFreeMap** (`positron` en claro y `dark` en oscuro). Sin cuentas, claves ni tarjetas; los pines siguen funcionando sin conexión.
- **Perfil y respaldo manual en Google Drive:** guarda tu nombre para personalizar el saludo y exporta un archivo `.json` completo (lugares, productos, historial, etiquetas y ajustes) mediante el menú nativo de compartir para guardarlo en **Google Drive**.
- **Tema claro/oscuro/sistema:** selector pill persistente en **Más → Apariencia** con paleta cálida **Coral Terracota** (`#E85D3F`) y tipografía **Plus Jakarta Sans**.

---

## Permisos en Android

GIP sigue el principio de **pedir cada permiso solo cuando lo necesitas** (no lanza ventanas invasivas al abrir la app por primera vez). Si niegas alguno, la app sigue funcionando sin bloquearse ni cerrarse:

| Permiso | ¿Para qué se usa? | ¿Cuándo se solicita? |
| --- | --- | --- |
| `CAMERA` | Tomar fotos rápidas de productos o portadas de locales (opcional). | Al tocar **Activar cámara** dentro de captura rápida o edición. |
| `ACCESS_FINE_LOCATION` / `ACCESS_COARSE_LOCATION` | Ordenar lugares por cercanía, sugerir el local actual y mostrar pines GPS en el mapa. | Al tocar **Más cercanos**, **Activar** / **Mi ubicación** en `Mapa` o **Guardar GPS actual**. |
| `VIBRATE` | Pulso háptico suave al mantener presionado 2 s el botón `+` para moverlo de lado. | Automático en Android (no muestra diálogo). |
| `INTERNET` | Descargar teselas vectoriales gratuitas de OpenFreeMap en `Mapa`. | Solo al abrir el mapa con conexión (el resto de la app es 100% offline). |

---

## Identidad visual

| Rol | Color | Hex | Uso principal |
| --- | --- | --- | --- |
| Primario | Coral Terracota | `#E85D3F` | Logo, botón circular `+`, pestaña activa y pines |
| Fondo | Crema Cálido | `#FAF8F5` | Lienzo principal en modo claro |
| Tarjetas | Blanco Puro | `#FFFFFF` | Contenedores de locales y productos (borde `#EAE4DC`) |
| Texto | Carbón Cálido | `#1F1D1A` | Títulos, precios y nombres de locales |
| Acento suave | Durazno Claro | `#FDECE8` | Chips seleccionados, pills `Pronto` y avisos cálidos |

---

## Stack tecnológico

- **React Native** `0.88.2` + **Expo SDK 58** + **TypeScript** (modo estricto)
- **Expo Router** (navegación basada en archivos)
- **Plus Jakarta Sans** (`expo-font` + `@expo-google-fonts/plus-jakarta-sans`)
- **expo-sqlite** (`PRAGMA foreign_keys = ON`, `ON DELETE CASCADE`, migraciones `PRAGMA user_version`, transacciones serializadas)
- **Zustand** (estado reactivo)
- **expo-blur** (barra inferior pill translúcida con blur nativo), **@gorhom/bottom-sheet**, **@shopify/flash-list** (v2 Masonry), **react-native-reanimated**, **react-native-gesture-handler**, **react-native-worklets**
- **expo-camera**, **expo-location**, **@maplibre/maplibre-react-native** (OpenFreeMap), **expo-file-system**, **expo-image-manipulator**, **expo-sharing**, **expo-crypto**, **expo-system-ui**
- **lucide-react-native**

---

## Estructura del proyecto

```text
app/                  # Rutas de Expo Router (_layout.tsx, tabs con BlurTargetView, place/[id].tsx)
assets/               # Logos, ícono adaptativo, splash, demo offline (demo/) y capturas (screenshots/)
src/
├── constants/        # Registro de imágenes demo empaquetadas (demoAssets.ts)
├── db/               # Conexión SQLite, esquema v1–v2, seed inicial (demoSeed.ts) y queries
├── store/            # Stores de Zustand (datos reactivos, tema, nombre, fabSide, privacidad)
├── screens/          # HomeScreen, MapScreen, PlaceDetailScreen, MoreScreen
├── components/       # BottomBar (blur pill + FAB movible), TabBlurContext, QuickAddSheet,
│                     # PlaceEditSheet, ProductEditSheet, BentoCard, CollageThumbnail,
│                     # ProductCard, PriceBadge, PriceHistoryList, CameraCaptureBox
├── hooks/            # useTheme, useCameraPermission, useLocation
├── services/         # imageService (<=1080px, JPEG 0.7) y backupService (JSON -> Drive/compartir)
├── theme/            # Tokens Coral Terracota / Crema Cálido / Carbón Cálido + Plus Jakarta Sans
├── types/            # Tipos e interfaces de dominio
└── utils/            # Formato de moneda, fechas, Haversine y validaciones
releases/             # APK lista para descargar desde GitHub
```

---

## Desarrollo local

```bash
npm install --legacy-peer-deps
npx expo start
```

### Compilar Android localmente

```bash
npx expo prebuild --platform android
npx expo run:android
```

> **Nota para Windows:** si Gradle/Ninja falla por rutas largas (`MAX_PATH` > 260 caracteres) en `react-native-reanimated` o `react-native-gesture-handler`, redirige `externalNativeBuild.cmake.buildStagingDirectory` a una ruta corta (ej. `C:/scxx/<modulo>`) y usa Ninja `1.12.1+` vía `-DCMAKE_MAKE_PROGRAM`.

### Verificación

```bash
npx tsc --noEmit
npx expo-doctor
```

---

## Licencia

Distribuido bajo licencia MIT. Consulta [LICENSE](LICENSE).
