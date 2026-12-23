# GIP — Estado del Proyecto (`project_status.md`)

> Registro vivo del progreso, decisiones técnicas, equipo de agentes y verificaciones de **GIP** (antes SnapCost).

## Resumen Actual

- **Estado del MVP:** **Completado y rebrandeado a GIP (`com.gip.app`)** — verificado con compilación estricta y pruebas físicas E2E en vivo en emulador Android **Pixel 8 (`emulator-5554`, Android 15 / API 35)**!
- **Calidad verificada:**
  - `npx tsc --noEmit`: **PASS** (0 errores)
  - `npx --yes expo-doctor`: **PASS** (`20/20`)
  - `npx expo export --platform android`: **PASS** (`4,287` módulos, `7.5 MB` `.hbc`)
  - `adb logcat` (verificación GIP): **`FATAL EXCEPTION: 0`**, **errores SQLite: `0`**
- **Entorno Android local:** Android Studio `2026.2.3.7`, `ANDROID_HOME`, `JAVA_HOME`, `PATH` configurados; `expo-system-ui@~58.0.7`; APK Debug `x86_64` compilado con Ninja `1.12.1` + `C:/scxx/<modulo>`.
- **Release APK lista para GitHub:** `releases/GIP-v1.0.0.apk` (**`54.5 MB`**, `arm64-v8a`, standalone con Hermes + R8 + **MapLibre v11.5.2 / OpenFreeMap**, sin API key, **Plus Jakarta Sans**, **`expo-blur`**, nuevo logo geométrico **GIP**, **`MoreScreen` v2**, respaldo JSON hacia Google Drive y **demo offline inicial con 5 fotos reales de Nano Banana**) + `README.md` en español.
- **Identidad y estilo visual actual:** **GIP** — paleta cálida **Coral Terracota** (`#E85D3F`), **Crema Cálido** (`#FAF8F5`), **Blanco Puro** (`#FFFFFF`, borde `#EAE4DC`), **Carbón Cálido** (`#1F1D1A`) y **Durazno Claro** (`#FDECE8`); modo oscuro cálido armonizado (`#141210` / `#1E1B18` / `#27231F` / `#3A342E` / `#F07154` / `#FAF8F5`); tipografía **`Plus Jakarta Sans`**; **`BottomBar` de 3 tabs simétricas con pill durazno + FAB squircle coral `+`**; buscador en vivo y saludo personalizado **`Hola, <nombre>`** en `Inicio`; perfil editable y **Subir respaldo a Google Drive** (`expo-sharing`) + selector **`Sistema / Claro / Oscuro`** en `Más`; unidad **`metro`** y **orden inteligente de unidades más usadas (`orderedUnits`)**.
- **Nota de compatibilidad de datos:** El nombre interno de archivo SQLite se mantuvo intencionalmente como `snapcost.db` en `src/db/schema.ts` para preservar datos locales previos sin migraciones destructivas.
- **Última actualización:** 2026-12-22

---

## Equipo de 6 Agentes Locales (`.agents/agents/`, Modelo: `Gemini Helium (Medium)`)

| Archivo | Rol | Tipo |
| --- | --- | --- |
| `.agents/agents/qa-tester.md` | QA Engineer (Prueba Física) | R/W |
| `.agents/agents/mobile-first-designer.md` | Mobile-First UI/UX Designer | Auditoría |
| `.agents/agents/db-state-architect.md` | DB & State Architect | R/W |
| `.agents/agents/navigation-ui-engineer.md` | Navigation & UI Engineer | R/W |
| `.agents/agents/hardware-media-engineer.md` | Hardware, Maps & Media Engineer | R/W |
| `.agents/agents/code-reviewer-auditor.md` | Code Reviewer & Auditor | Auditoría |

---

## Plan por Fases (MVP)

- [x] **Fase 1 — Base y Datos** *(Completada y verificada físicamente)*
- [x] **Fase 2 — Hardware y Servicios** *(Completada y verificada)*
- [x] **Fase 3 — Captura Rápida (`QuickAddSheet`)** *(Completada y verificada físicamente)*
- [x] **Fase 4 — Pantalla Principal (Home: Bento Grid y collages)** *(Completada y verificada físicamente)*
- [x] **Fase 5 — Detalle del Lugar y Producto** *(Completada y verificada físicamente)*
  - `PriceBadge.tsx`, `ProductCard.tsx` (Masonry), `PriceHistoryList.tsx`, `PlaceEditSheet.tsx`, `ProductEditSheet.tsx` y `PlaceDetailScreen.tsx`.
  - Migrados `PlaceEditSheet` y `ProductEditSheet` de `<BottomSheetModal>` a `<BottomSheet>` tras detectar en el Pixel 8 que el portal de `BottomSheetModal` quedaba detrás de `Stack.Screen` en Android Fabric.
- [x] **Fase 6 — Mapa y Vista "Más"** *(Completada y verificada físicamente)*
  - `MapScreen.tsx` con `react-native-maps` (`MapView`/`Marker`) protegido por `EXPO_PUBLIC_GOOGLE_MAPS_API_KEY` en Android para evitar el crash nativo `API key not found`; cuando no hay API key, renderiza vista offline limpia con lista GPS, distancia, navegación a productos y apertura en mapa externo (`geo:`).
  - `MoreScreen.tsx` pulida con los 3 placeholders aprobados (*Gestor de Etiquetas*, *Comparador de Precios*, *Exportar a CSV*).
- [x] **Fase 7 — Pulido y Verificación Física Integral** *(Completada — APROBADA)*
  - Contrastes dark WCAG AA corregidos (`danger`/`priceUp` `#FCA5A5`), Masonry simétrico, tipografía mínima `12sp`, `disabled` en `CameraCaptureBox` y pestañas durante guardado/borrado, rollback de fotos y manejo seguro de `BackHandler`.

---

## Verificación Física E2E GIP (`emulator-5554`, Pixel 8, Android 15)

| Paso | Resultado | Evidencia |
| --- | --- | --- |
| Identidad GIP (`com.gip.app`), paleta Coral/Crema, `Plus Jakarta Sans`, `BottomBar` durazno + FAB squircle coral | **PASS** | `01_gip_home_empty.png` |
| `Más` → Perfil editable (`"Uriel"`) + persistencia y saludo `Hola, Uriel` en `Inicio` | **PASS** | `02_gip_more_light.png` |
| `Subir respaldo a Google Drive` → hoja nativa de compartir con `gip-respaldo-2026-12-22.json` y opción **Drive** | **PASS** | `03_gip_share_sheet.png` |
| Crear `"Central de Abastos"` + `"Tomate saladet"` (`$45 / kg`, etiqueta `Verduras`) + tarjeta en Bento Grid | **PASS** | `04_gip_home_filled.png` |
| Búsqueda en vivo (`"Tomate"`, `"zzz"` sin resultados, limpiar) | **PASS** | Verificado vía UI dump en `qa_gip` |
| Modo oscuro cálido armonizado y restauración a modo claro | **PASS** | `05_gip_home_dark.png` |
| `adb logcat` final | **PASS** | `0` `FATAL EXCEPTION`, `0` errores SQLite |

Capturas guardadas en: `C:\Users\uriel\.gemini\antigravity\brain\0f2ca839-5996-4375-a058-589a9e461af8\scratch\qa_gip\`

---

## Verificación Física E2E MVP Anterior (`emulator-5554`, Pixel 8, Android 15)

| Paso | Resultado | Evidencia |
| --- | --- | --- |
| Home vacío → Bottom Bar (`Inicio / Mapa / + / Más`) | **PASS** | 0 crashes, contrato `expo-router@58.1.2` verificado |
| `QuickAddSheet` (sin foto) + crear lugar + precio + unidad + etiqueta al vuelo | **PASS** | `Central de Abastos`, `Pasillo 4 Local 12`, `Tomate saladet $45.50 / kg`, `Verduras` |
| `PlaceDetailScreen` Masonry + header `Pasillo 4 Local 12 · 1 producto` | **PASS** | `06_place_detail_light.png` |
| `ProductEditSheet` visible + baja de precio (`45.50 → 39.00`) | **PASS** | `PriceBadge` verde `↘ -$6.50` (`10_price_down_green.png`) |
| Subida de precio (`39.00 → 52.00`) + pestaña `Historial (3)` + botón atrás | **PASS** | `PriceBadge` rojo `↗ +$13.00` (`11_price_up_red.png`) y 3 entradas (`Actual`, `-$6.50`, `Inicial`) (`12_price_history.png`) |
| `PlaceEditSheet` visible + permiso GPS concedido + timeout graceful | **PASS** | `03_place_edit_sheet.png` (sin crash ante timeout del emulador) |
| `MapScreen` sin crash (modo offline sin API key Google Maps) | **PASS** | `13_map_fallback_light.png` |
| Crear y eliminar `"Cebolla blanca"` (`$28 / kg`) con `Alert` de confirmación | **PASS** | Eliminado limpiamente, `Tomate saladet` intacto |
| Persistencia SQLite tras `am force-stop` + Modo oscuro | **PASS** | `14_place_detail_dark_badge.png`, `14b_product_edit_dark.png` |
| `adb logcat` final | **PASS** | `FATAL_COUNT: 0`, `SQLITE_ERR_COUNT: 0`, `JS_ERR_COUNT: 0` |

Capturas guardadas en: `C:\Users\uriel\.gemini\antigravity\brain\0f2ca839-5996-4375-a058-589a9e461af8\scratch\qa_emulator\`

---

## Notas Menores / Próximos Pasos Opcionales (Post-MVP)

1. **Detalles visuales Low en GIP (no bloqueantes):**
   - En `HomeScreen` vacío, el texto de `EmptyState` aún menciona `"barra inferior"` en lugar del botón flotante `+`.
   - En el viewport inicial de `MoreScreen` (sin scroll), el FAB flotante `+` se superpone parcialmente al badge `"Próximamente"` de la primera tarjeta de `HERRAMIENTAS` hasta hacer scroll.
2. **Prueba con cámara y GPS reales:** El emulador verificó el flujo sin foto y el permiso/timeout de GPS; validar captura de foto real, compresión `≤ 1080px` y ubicación real en un teléfono físico Android al descargar la APK desde GitHub.
3. **Encabezados de agentes locales (opcional):** Los archivos de `.agents/agents/*.md` conservan referencias de texto al nombre anterior (`SnapCost`); se pueden actualizar si se desea uniformidad documental.
4. **Notas previas no bloqueantes:** Warnings dev upstream de Reanimated 4 y `expo.modules.sqlite.SQLAction`; `priceInput` en `ProductEditSheet` muestra decimales dinámicos (`39`/`52`/`45.5`).

---

## Bitácora de Actualizaciones

- **2026-12-23 — Indicadores Claros de Cambio de Precio (solo dentro del lugar):**
  - `HomeScreen` / `BentoCard`: se mantiene únicamente la etiqueta flotante de referencia del lugar (`Pasillo 4, Local 12`), sin badges de precio.
  - `PriceBadge.tsx`: borde fino verde/rojo armonizado con la paleta GIP y soporte opcional `showDirectionLabel` (`Bajó $X` / `Subió $X`).
  - `ProductCard.tsx`: muestra el precio anterior tachado (`Antes $X`) + badge verde/rojo (`Bajó $15.00` / `Subió $3.00`) cuando el producto cambió desde la última actualización.
  - `PlaceDetailScreen.tsx`: barra resumen superior (`Desde tu última actualización:`) con pills `1 bajó` / `1 subió` cuando algún producto del lugar varió de precio.
  - **`npx tsc --noEmit`**: 0 errores. **`qa-tester`** en Pixel 8: **100% PASS** (`0` `FATAL EXCEPTION`, `0` errores JS). Capturas en `scratch/qa_gip_prices/`.
  - Recompilada **`releases/GIP-v1.0.0.apk` (`54.5 MB`, `arm64-v8a`, Hermes + R8)** con **`BUILD SUCCESSFUL in 1m 25s`**.
- **2026-12-22 — FAB `+` Movible (Zurdos/Diestros, hold 2s) + Nota de Privacidad Local:**
  - Persistidos `fab_side` (`'left' | 'right'`) y `privacy_note_dismissed` en `app_settings` (`src/db/settings.ts`, `src/types/domain.ts`, `src/store/useUiStore.ts`, `src/store/useDataStore.ts`).
  - `src/components/BottomBar.tsx`: `Gesture.Race(pan, tap)` con `activateAfterLongPress(2000)` + `react-native-reanimated` + `scheduleOnRN`; al sostener 2s vibra suavemente, se oscurece (`overlay`), muestra guías punteadas izquierda/derecha, se arrastra horizontalmente con resorte y guarda la posición en SQLite. Tap rápido sigue abriendo `QuickAddSheet` al instante.
  - `src/screens/MapScreen.tsx`: invierte automáticamente `Mi ubicación` y atribución `(i)` cuando `fabSide === 'left'`.
  - `src/screens/HomeScreen.tsx`: tarjeta cálida descartable (`Entendido` / `X`) explicando que GIP vive 100% en local y ningún registro se comparte (solo copias manuales en Google Drive).
  - `src/screens/MoreScreen.tsx`: franja fija de privacidad en **Respaldo en Google Drive** y tip corto sobre el gesto de 2 segundos bajo **Apariencia**.
  - **`npx tsc --noEmit`**: 0 errores. **`qa-tester`** en Pixel 8: **100% PASS** (arrastre real 2s → izquierda, `Mapa` espejeado, persistencia tras `force-stop`, nota descartada, `0` crashes / `0` errores Reanimated/Worklets/JS). Capturas en `scratch/qa_gip_fab/`.
  - Recompilada **`releases/GIP-v1.0.0.apk` (`54.5 MB`, `arm64-v8a`, Hermes + R8)** con **`BUILD SUCCESSFUL in 1m 19s`**.
- **2026-12-22 — Nuevo Logo Geométrico `GIP` + Rediseño de `Más` (`MoreScreen` v2):**
  - Actualizado `assets/gip-logo.png` (`2000×2000` transparente) y generado `assets/gip-logo-sm.png` (`600×220` recortado nítido, `62 KB`). Integrado en el header de `HomeScreen.tsx`, el footer de `MoreScreen.tsx` y `README.md`.
  - Rediseñada `MoreScreen.tsx` acorde a la identidad visual de **GIP**: tarjeta hero de perfil con avatar circular coral + anillo durazno e inicial, saludo `¡Hola, <nombre>!` y conteo en vivo; tarjeta de **Respaldo en Google Drive** con pills (`lugares`, `productos`, `Offline`); selector de **Apariencia** estilo pill coral idéntico a `Más recientes / Más cercanos` y al `BottomBar`; lista agrupada **`PRÓXIMAS HERRAMIENTAS`** con divisores sutiles y pills **`Pronto`**; y pie de marca con el nuevo logo **`GIP`**.
  - **`npx tsc --noEmit`**: 0 errores. **`qa-tester`** en Pixel 8: **4/4 PASS** (`0` `FATAL EXCEPTION`, `0` errores JS). Capturas en `scratch/qa_gip_more_v2/`.
  - Recompilada **`releases/GIP-v1.0.0.apk` (`54.5 MB`, `arm64-v8a`, Hermes + R8)** con **`BUILD SUCCESSFUL in 2m 46s`**.
- **2026-12-22 — Menú Inferior Pill Translúcido con Blur Alto (`expo-blur`) + FAB Circular `+`:**
  - Instalado `expo-blur@~58.0.7` (API SDK 58 con `BlurTargetView` + `blurMethod="dimezisBlurViewSdk31Plus"`).
  - Creado `src/components/TabBlurContext.tsx` (envuelve cada pestaña en `app/(tabs)/index.tsx`, `map.tsx`, `more.tsx` con `BlurTargetView` y registra el ref con callback estable para evitar ciclos de render).
  - Rediseñado `src/components/BottomBar.tsx` como **barra flotante estilo pill** idéntica al selector superior (`Más recientes / Más cercanos`): `intensity={92}`, `blurReductionFactor={2}`, velo translúcido equilibrado (`rgba(255,255,255,0.64)` en claro / `rgba(24,21,18,0.62)` en oscuro), borde de vidrio sutil, pestaña activa coral rellena con texto/ícono blanco e inactivas de alto contraste.
  - Botón flotante **`+`** actualizado a **círculo perfecto** (`58×58`, `borderRadius: 29`).
  - Ajustados despejes inferiores de `HomeScreen`, `MoreScreen` y `MapScreen` (`attribution` y `Mi ubicación` sin traslapes).
  - **`qa-tester`** encontró y verificamos el fix de un loop de `useEffect` en `TabBlurContext.tsx`; re-verificación en Pixel 8: **5/5 PASS** (`0` `FATAL EXCEPTION`, `0` errores `BlurView` o JS). Capturas en `scratch/qa_gip_blur/`.
  - Recompilada **`releases/GIP-v1.0.0.apk` (`54.4 MB`, `arm64-v8a`, Hermes + R8)** con **`BUILD SUCCESSFUL in 2m 53s`**.
- **2026-12-22 — Saludo `¡Hola!`, Redondeo Unificado, Bento 1+2 y Demo con Fotos Reales (Nano Banana):**
  - Saludo actualizado a **`¡Hola!`** / **`¡Hola, <nombre>!`** en `HomeScreen.tsx`.
  - Redondeo unificado desde `src/theme/tokens.ts` (`sm: 12`, `md: 16`, `card: 20`, `sheet: 28`, `full: 9999`) y aplicado estilo *pill* consistente (`radii.full`) en el buscador de `Inicio`, controles segmentados (`Más recientes / Más cercanos`, `Apariencia`, `Detalles / Historial`), inputs y botones principales/secundarios de `MoreScreen`, `MapScreen`, `EmptyState`, `CameraCaptureBox`, `QuickAddSheet`, `PlaceEditSheet` y `ProductEditSheet`; FAB squircle de `BottomBar` ajustado a `radii.card` (`20`).
  - Layout Bento en `HomeScreen.tsx` actualizado para que **únicamente el primer local (más reciente/cercano)** ocupe doble ancho arriba (`featured`) y todos los demás hacia abajo se dividan en filas de **2 columnas** (`compact`).
  - Generadas **5 fotos realistas con Nano Banana** (`assets/demo/`: `central_abastos.jpg`, `abarrotes_don_pepe.jpg`, `local_38_plasticos.jpg`, `tomate_saladet.jpg`, `aguacate_hass.jpg` — `~480 KB` totales, reencuadradas las de producto a `4:3` para centrar el producto en tarjetas Masonry y previews horizontales).
  - Creados `src/constants/demoAssets.ts` (resolución `demo://` sin dependencias nativas extra) y `src/db/demoSeed.ts` (siembra una sola vez en instalaciones limpias, protegida por `demo_seeded = '1'` en `app_settings`); actualizados `imageService.ts`, `CollageThumbnail`, `ProductCard` y `CameraCaptureBox`.
  - Corregido también el texto de `EmptyState` en `HomeScreen` (`"botón flotante +"`).
  - **`npx tsc --noEmit`**: 0 errores. **`qa-tester`** en Pixel 8: **6/6 PASS** (`0` `FATAL EXCEPTION`, `0` errores SQLite/JS). Capturas en `scratch/qa_gip_demo/`.
  - Recompilada **`releases/GIP-v1.0.0.apk` (`54.5 MB`, `arm64-v8a`, Hermes + R8)** con **`BUILD SUCCESSFUL in 2m 9s`**.
- **2026-12-22 — Rebrand completo a GIP + Tipografía `Plus Jakarta Sans` + Perfil + Respaldo Google Drive + Release APK `GIP-v1.0.0.apk`:**
  - Actualizada la identidad completa a **GIP** (`com.gip.app`, esquema `gip`, iconos y splash con `#FAF8F5`, `assets/gip-icon*.png`, `assets/gip-logo*.png`), eliminando la APK previa `releases/SnapCost-v1.0.0.apk` y desinstalando `com.snapcost.app` del emulador.
  - Aplicada la paleta exacta de marca en `src/theme/tokens.ts`: **Coral Terracota** (`#E85D3F`), **Crema Cálido** (`#FAF8F5`), **Blanco Puro** (`#FFFFFF`, borde `#EAE4DC`), **Carbón Cálido** (`#1F1D1A`) y **Durazno Claro** (`#FDECE8`), además del modo oscuro cálido armonizado.
  - Integrada **`Plus Jakarta Sans`** (pesos 400–800) vía `expo-font` + `@expo-google-fonts/plus-jakarta-sans`.
  - Rediseñada `BottomBar` (pill durazno `#FDECE8` + acento coral `#E85D3F` + FAB squircle `58×58` `borderRadius: 18`), `HomeScreen` (logo GIP, saludo `Hola` / `Hola, <nombre>`, buscador en vivo con debounce de 180ms, sin ícono de tema) y `MoreScreen` (sección **Tu perfil** editable + **Subir respaldo a Google Drive** vía `src/services/backupService.ts` y `expo-sharing`).
  - Actualizados `README.md` y `AGENTS.md` para GIP; compilada la **APK standalone `releases/GIP-v1.0.0.apk` (`53.9 MB`, `arm64-v8a`, Hermes + R8)** en `5m 21s`.
  - **`qa-tester`** ejecutó 9 pruebas físicas E2E en `emulator-5554`: **9/9 PASS** con `0` `FATAL EXCEPTION` y `0` errores SQLite. Capturas en `scratch/qa_gip/`.
- **2026-12-22 — Fase 1:** Base Expo SDK 58, SQLite (`PRAGMA foreign_keys = ON`, migraciones, índices, transacciones serializadas), Zustand, tokens WCAG, Expo Router y Bottom Bar SDK 58.
- **2026-12-22 — Fase 2 + Auditoría/Limpieza de Skills Globales:** `expo-camera`, `expo-location`, `expo-image-manipulator`, `react-native-maps`, permisos en español, `src/utils/` (13/13 unit tests), `imageService.ts`, hooks, limpieza automática en `useDataStore.ts` y parcheo de las 6 skills globales con observaciones.
- **2026-12-22 — Fase 3:** `CameraCaptureBox`, `PlacePickerSection`, `UnitPicker`, `TagSelector`, `QuickAddSheet` (orden estricto de 7 pasos + rollback de foto y protección contra lugares duplicados) + 14 mejoras.
- **2026-12-22 — Fase 4 + `.agents/agents/`:** `CollageThumbnail`, `BentoCard`, `HomeScreen` Bento Grid + GPS + pull-to-refresh + 7 mejoras; eliminada `.claude/` de la plantilla Expo y creados los 6 agentes locales en `.agents/agents/`.
- **2026-12-22 — Migración completa a MapLibre v11.5.2 + OpenFreeMap (sin API key) + APK final:**
  - Desinstalado `react-native-maps` e instalado `@maplibre/maplibre-react-native@11.5.2` (plugin en `app.json`).
  - Reescrito `MapScreen.tsx` con estilos vectoriales gratuitos de OpenFreeMap (`positron` en claro, `dark` en oscuro), cámara `CameraRef`, `Marker`, `UserLocation`, avisos no bloqueantes, botón `Mi ubicación` sin traslape con el FAB `+` y tarjeta flotante con `Ver productos` + `Ruta` externa (`geo:`).
  - Actualizados `AGENTS.md` y `README.md`.
  - Prebuild Android + build Debug `x86_64` (`3m 4s`) + **`qa-tester`** verificó físicamente ambos estilos vectoriales sobre Ciudad de México en `emulator-5554` (`0` crashes, `0` errores JS/SQLite) y confirmó header de Inicio sin ícono de tema.
  - Compilada la **APK standalone final `releases/SnapCost-v1.0.0.apk` (`53.5 MB`, `arm64-v8a`, R8 + Hermes)** con **`BUILD SUCCESSFUL`**.
- **2026-12-22 — Limpieza de header en Inicio:**
  - Eliminado el botón rápido de cambio de tema (sol/luna) de `HomeScreen.tsx`; el selector **Sistema / Claro / Oscuro** queda centralizado únicamente en **Más → Apariencia**.
- **2026-12-22 — Modo Oscuro Minimalismo Suizo Refinado + Unidad `metro` + Unidades Más Usadas + APK v2:**
  - `darkColors` afinado a carbono mate arquitectónico (`#09090B`, `#111113`, `#18181B`, `#1E1E22`, hairlines `#27272A`, texto `#FAFAFA`, `shadowOpacity: 0` en tarjetas para eliminar sombras lodosas) y arreglada cápsula redondeada de `BottomBar` (`borderRadius: 15`, `overflow: 'hidden'`).
  - Agregada unidad **`metro`** (`SaleUnit` / `SALE_UNITS` / `formatUnitLabel`) y ordenamiento dinámico **`orderedUnits`** en SQLite (`getUnitUsageOrder` + `last_used_unit` en `app_settings`) conectado a `QuickAddSheet` (auto-preselecciona la #1) y `ProductEditSheet`.
  - **`qa-tester`** verificó físicamente en `emulator-5554`: carbono mate + hairlines, pill redondeada en `Más`, `kg` primero/preseleccionado, creación con `metro` (`Cable UTP`) reordenando `metro` al #1, limpieza y `0` crashes/errores SQLite/JS.
  - Recompilada **`releases/SnapCost-v1.0.0.apk` (`42.9 MB`, `arm64-v8a`)** en `1m 11s`.
- **2026-12-22 — Minimalismo Suizo, Cambio de Tema, FAB Flotante, README y Release APK:**
  - Migración SQLite `v1 → v2` (`app_settings`) + `src/db/settings.ts` + persistencia de `themeMode` (`'system' | 'light' | 'dark'`) en `useUiStore`.
  - Rediseño completo a **Minimalismo Suizo** en `src/theme/tokens.ts`, `useTheme.ts`, `app/_layout.tsx`, `HomeScreen.tsx` (toggle rápido de sol/luna) y `MoreScreen.tsx` (selector `Sistema / Claro / Oscuro`).
  - `BottomBar.tsx` rediseñada a **3 tabs simétricas (`Inicio`, `Mapa`, `Más`) + FAB circular `+` flotante abajo a la derecha**.
  - **`qa-tester`** verificó físicamente en `emulator-5554`: migración `v1 → v2`, tema claro/oscuro, `QuickAddSheet` oscuro, persistencia tras `am force-stop` y `logcat` sin crashes ni errores SQLite/JS.
  - Creado `README.md` en español para GitHub y compilada la **APK standalone `releases/SnapCost-v1.0.0.apk` (`42.8 MB`, `arm64-v8a`, R8 + Hermes embebido)** con **`BUILD SUCCESSFUL`**.
- **2026-12-22 — Entorno Android + Fases 5, 6 y 7 (MVP COMPLETADO):** Instalado Android Studio `2026.2.3.7` + AVD Pixel 8 (API 35) + `expo-system-ui` + build Debug `x86_64` (Ninja `1.12.1`). Implementadas `PlaceDetailScreen` Masonry, `PriceBadge`, `ProductCard`, `PriceHistoryList`, `PlaceEditSheet`, `ProductEditSheet`, `MapScreen` y `MoreScreen`. QA físico descubrió **2 Blockers reales** (`BottomSheetModal` oculto en Fabric + crash nativo de Google Maps sin API key), ambos corregidos y re-verificados físicamente con **100% PASS** y `0` crashes.
