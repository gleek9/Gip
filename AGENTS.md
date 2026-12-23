# AGENTS.md — GIP (App de Lugares y Precios para Emprendedores)

## 1. Visión General del Proyecto

Aplicación móvil multiplataforma (**GIP**, antes SnapCost; prioridad Android, preparada para iOS) diseñada para que emprendedores registren proveedores, locales, productos y precios de forma ultra rápida en campo. Debe operar bajo un enfoque **offline-first** (funcionar sin internet en mercados, bodegas o centrales) con una interfaz cálida y moderna (**Coral Terracota `#E85D3F`**, **Crema Cálido `#FAF8F5`**, **Blanco Puro `#FFFFFF`**, **Carbón Cálido `#1F1D1A`**, **Durazno Claro `#FDECE8`** y tipografía **Plus Jakarta Sans**).

---

## 2. Stack Tecnológico Obligatorio

* **Framework:** React Native con Expo (SDK más reciente) y **TypeScript** (modo estricto).
* **Entorno de Compilación y Pruebas:** **Development Build (EAS)** (requerido para `react-native-maps`, animaciones nativas y permisos sin limitaciones de Expo Go).
* **Navegación:** **Expo Router** (rutas en `app/` que delegan la UI a `src/screens/`).
* **Estado y Reactividad:** **Zustand** (estado de UI y refresco reactivo tras operaciones en SQLite).
* **Base de Datos Local:** `expo-sqlite` (almacenamiento local persistente).
* **UUIDs:** `expo-crypto` (`Crypto.randomUUID()`).
* **Interfaz, Gestos y Listas:**
  * `@gorhom/bottom-sheet` para el panel deslizable de captura rápida.
  * `@shopify/flash-list` (con soporte `masonry`) para cuadrículas de productos y listados eficientes.
  * `react-native-gesture-handler` y `react-native-reanimated`.
* **Estilos y Tema:** `StyleSheet` nativo con tokens centralizados en `src/theme/` (soporte automático de **modo claro/oscuro del sistema** vía `useColorScheme()`).
* **Hardware y Mapas:**
  * `expo-camera` (vista previa en vivo dentro del Bottom Sheet).
  * `expo-location` (geolocalización para ordenar por cercanía y auto-detectar locales).
  * `@maplibre/maplibre-react-native` (mapas vectoriales gratuitos con OpenFreeMap `positron` / `dark`, sin API key).
* **Almacenamiento de Imágenes:** `expo-file-system` + `expo-image-manipulator` (comprimir fotos antes de guardar localmente).
* **Iconografía:** `lucide-react-native`.

---

## 3. Modelo de Datos (SQLite)

### Reglas Globales de Base de Datos

* Activar **`PRAGMA foreign_keys = ON;`** en cada apertura de conexión.
* Configurar **`ON DELETE CASCADE`** en las claves foráneas para evitar registros huérfanos.
* Guardar todas las marcas de tiempo (`created_at`, `updated_at`, `recorded_at`) como `INTEGER` en **milisegundos Unix** (`Date.now()`).
* Gestionar migraciones de esquema mediante `PRAGMA user_version`.

### Tablas

1. **`places`**
   * `id` (`TEXT PRIMARY KEY` — UUID)
   * `name` (`TEXT NOT NULL`)
   * `address_reference` (`TEXT NULL`) — Dirección o referencia del local (ej. "Pasillo 4, Local 12").
   * `latitude` (`REAL NULL`)
   * `longitude` (`REAL NULL`)
   * `cover_photo_uri` (`TEXT NULL`) — Foto del local; si es `NULL`, la UI genera un collage con productos.
   * `created_at` (`INTEGER NOT NULL`)
   * `updated_at` (`INTEGER NOT NULL`)

2. **`products`**
   * `id` (`TEXT PRIMARY KEY` — UUID)
   * `place_id` (`TEXT NOT NULL`, `FOREIGN KEY -> places(id) ON DELETE CASCADE`)
   * `name` (`TEXT NOT NULL`)
   * `photo_uri` (`TEXT NULL`) — Opcional; se puede registrar un producto sin foto.
   * `current_price` (`REAL NOT NULL`)
   * `previous_price` (`REAL NULL`)
   * `unit` (`TEXT NOT NULL DEFAULT 'pieza'`) — Unidad de venta (ej. `pieza`, `kg`, `metro`, `docena`, `caja`, `paquete`, `litro`, `otro`).
   * `notes` (`TEXT NULL`)
   * `created_at` (`INTEGER NOT NULL`)
   * `updated_at` (`INTEGER NOT NULL`)

3. **`price_history`**
   * `id` (`TEXT PRIMARY KEY` — UUID)
   * `product_id` (`TEXT NOT NULL`, `FOREIGN KEY -> products(id) ON DELETE CASCADE`)
   * `price` (`REAL NOT NULL`)
   * `recorded_at` (`INTEGER NOT NULL`)

4. **`tags`**
   * `id` (`TEXT PRIMARY KEY` — UUID)
   * `name` (`TEXT NOT NULL UNIQUE COLLATE NOCASE`)

5. **`product_tags`**
   * `product_id` (`TEXT NOT NULL`, `FOREIGN KEY -> products(id) ON DELETE CASCADE`)
   * `tag_id` (`TEXT NOT NULL`, `FOREIGN KEY -> tags(id) ON DELETE CASCADE`)
   * `PRIMARY KEY (product_id, tag_id)`

### Índices Recomendados

* `idx_places_updated_at` en `places(updated_at DESC)`
* `idx_products_place_id` en `products(place_id)`
* `idx_products_updated_at` en `products(updated_at DESC)`
* `idx_price_history_product_recorded` en `price_history(product_id, recorded_at DESC)`
* `idx_product_tags_tag_id` en `product_tags(tag_id)`

### Reglas Transaccionales y de Archivos

* **Alta de producto:** Insertar en `products`, asociar `product_tags` e insertar el precio inicial en `price_history` dentro de una **misma transacción SQLite**.
* **Cambio de precio:** Si el nuevo precio difiere de `current_price`, copiar el `current_price` anterior a `previous_price`, actualizar `current_price` e insertar un nuevo registro en `price_history` (en una misma transacción).
* **Eliminación de producto o lugar:** Pedir confirmación explícita al usuario; eliminar de SQLite (cascada) y borrar del disco todas las fotos locales asociadas (`photo_uri` / `cover_photo_uri`) para evitar archivos huérfanos.
* **Reemplazo de foto:** Al tomar/retomar o cambiar una foto, eliminar el archivo anterior del disco una vez persistido el nuevo.

---

## 4. Especificación de Pantallas y Flujos (UI/UX)

### A. Barra de Navegación Inferior (Bottom Bar — 4 elementos)

1. **Home (Inicio):** Regresa a la pantalla principal con la cuadrícula de lugares.
2. **Mapa:** Lleva a la vista de mapa de lugares guardados.
3. **Botón Central Destacado (`+`):** Botón principal grande con ícono de agregar/nota. Abre el **Bottom Sheet de Captura Rápida** desde cualquier pantalla.
4. **Más:** Espacio reservado para herramientas futuras.

### B. Pantalla Principal (Home)

* **Header:** Selector para alternar entre **Más recientes** y **Más cercanos** (solicita/activa permiso de GPS). Los lugares sin coordenadas aparecen al final al ordenar por cercanía.
* **Contenido:** Cuadrícula tipo **Bento Grid** mostrando los lugares (`places`) registrados.
* **Tarjetas de Lugar:**
  * Si el lugar tiene `cover_photo_uri`, mostrar esa imagen.
  * Si no tiene foto de local, renderizar automáticamente un **collage (2x2 o 1+2)** usando las fotos más recientes de los productos de ese lugar (si tampoco hay fotos, mostrar un placeholder limpio con ícono).
  * Mostrar nombre del lugar, `address_reference` (si existe) y distancia aproximada (si GPS está activo y el lugar tiene coordenadas).
* **Estado vacío:** Si no hay lugares aún, mostrar una pantalla guía clara que invite a usar el botón `+`.
* **Interacción:** Al tocar una tarjeta, navegar a la **Vista de Detalle del Lugar**.

### C. Panel de Captura Rápida (`QuickAddSheet`)

* **Comportamiento:** Ventana emergente (`@gorhom/bottom-sheet`) que sube desde abajo y ocupa **máximo el 80% de la altura de la pantalla**. Se cierra con un botón `X` en la esquina superior, deslizando hacia abajo o con el botón atrás de Android.
* **Teclado y Scroll:** Usar `BottomSheetScrollView` y configuración adecuada de teclado en Android/iOS para que ningún campo ni el botón Guardar queden inaccesibles.
* **Orden estricto de los elementos (de arriba hacia abajo):**
  1. **Vista previa de la cámara:** Integrada en vivo para tomar foto del producto al instante, con opción de retomar u **omitir la foto** (la foto es **opcional**; el usuario puede guardar solo con nombre y precio).
  2. **Nombre del producto:** Input de texto (obligatorio).
  3. **Lugar:** Selector de lugares existentes. Si el usuario está cerca de uno (por GPS), sugerirlo. Permitir crear un lugar nuevo integrando coordenadas GPS actuales (opcionales), nombre y `address_reference` (opcional).
  4. **Precio y Unidad de venta:** Input numérico con formato de moneda (`> 0`, obligatorio) acompañado de un selector compacto de **unidad de venta** (`pieza`, `kg`, `docena`, `caja`, `paquete`, `litro`, etc.).
  5. **Etiquetas (Tags):** Recuadro horizontal compacto justo arriba de las notas. Muestra chips seleccionables para el tipo de producto y un botón `+` para crear nuevas etiquetas al vuelo (sin duplicados por mayúsculas/minúsculas).
  6. **Notas:** Área de texto multilínea para detalles adicionales (ej. "mayoreo a partir de 6 piezas").
  7. **Botón Guardar:** Valida campos, persiste en SQLite (incluyendo `price_history`), actualiza el store de Zustand y cierra el sheet.

### D. Vista de Detalle del Lugar (Productos)

* **Header del Lugar:** Nombre del lugar, `address_reference`, distancia (si aplica) y acciones para **editar el lugar** (nombre, referencia, portada, coordenadas GPS) o **eliminar el lugar** (con confirmación advirtiendo que se eliminarán sus productos y fotos).
* **Layout:** Cuadrícula asimétrica tipo **Pinterest (Masonry)** usando `@shopify/flash-list`.
* **Tarjetas de Producto:** Vista previa de la foto (o placeholder limpio si no tiene foto), nombre, precio actual con unidad (ej. `$45.00 / kg`) e **indicador visual de cambio de precio** (`PriceBadge`: verde si bajó respecto a `previous_price`, rojo si subió).
* **Estado vacío:** Si el lugar no tiene productos, mostrar mensaje claro invitando a registrar el primero.
* **Modal/Sheet de Detalle y Edición del Producto:** Al tocar un producto se abre un sheet/modal que permite:
  * **Editar:** Actualizar foto (tomar/reemplazar/quitar), nombre, precio, unidad de venta, etiquetas, notas y lugar. Aplica la regla transaccional de `price_history` si cambia el precio.
  * **Ver historial de precios:** Lista cronológica (más reciente primero) desde `price_history`, mostrando fecha, precio y diferencia respecto al registro anterior.
  * **Eliminar:** Borrar el producto previa confirmación (eliminando también su historial, relaciones de etiquetas y foto local).

### E. Vista de Mapa

* Muestra los lugares registrados con coordenadas válidas usando pines en `@maplibre/maplibre-react-native` (estilos vectoriales gratuitos OpenFreeMap `positron` en claro y `dark` en oscuro, sin API key), centrados en la ubicación actual del usuario.
* Si el permiso de GPS fue denegado o hay lugares sin coordenadas, mostrar un aviso discreto sin bloquear la pantalla.
* Al tocar un pin, mostrar una tarjeta flotante con vista previa del local (`cover_photo_uri` o collage), referencia opcional, acceso directo a sus productos y botón para abrir la ruta en mapa externo (`geo:`).

### F. Vista "Más"

* Pantalla limpia con placeholders listos para futuras fases: *Gestor de Etiquetas*, *Comparador de Precios* y *Exportar a CSV*.

---

## 5. Estructura de Carpetas

```text
app/                  # Rutas de Expo Router (_layout.tsx, tabs, place/[id].tsx)
src/
├── db/               # Conexión expo-sqlite, PRAGMAs, migraciones, queries y transacciones
├── store/            # Stores de Zustand (datos reactivos y control del QuickAddSheet)
├── screens/          # Pantallas principales (Home, Map, PlaceDetail, More)
├── components/       # Reutilizables (BentoCard, CollageThumbnail, QuickAddSheet,
│                     #   ProductEditSheet, PriceHistoryList, PriceBadge, EmptyState)
├── hooks/            # Manejo de GPS, cámara, permisos y tema
├── services/         # Compresión, guardado y borrado seguro de imágenes locales
├── theme/            # Tokens de diseño (colores claro/oscuro, tipografía, espaciado, radios)
├── types/            # Tipos e interfaces TypeScript de dominio
└── utils/            # Formato de moneda, fechas, distancia Haversine y validaciones
```

---

## 6. Reglas de Desarrollo para el Agente

1. **Idioma de la Interfaz:** Todo el texto visible para el usuario debe estar en **español**.
2. **Rendimiento de Imágenes:** Comprimir todas las fotos capturadas (máximo 1080px de ancho, calidad 0.7) antes de guardarlas en `FileSystem.documentDirectory/images/`. Limpiar siempre archivos reemplazados o eliminados.
3. **Manejo de Permisos:** Solicitar permisos de Cámara y Ubicación de forma amigable y manejar estados de denegación sin crashear la app (el usuario siempre debe poder registrar productos sin foto y lugares sin GPS).
4. **Validaciones Mínimas:**
   * Nombre de lugar y producto obligatorios (no vacíos tras `trim()`).
   * Precio numérico finito y `> 0`.
   * Unidad de venta válida (default `'pieza'`).
   * Etiquetas normalizadas (`trim()`, únicas sin distinguir mayúsculas/minúsculas).
5. **Diseño Visual:** Estética limpia, moderna, bordes redondeados (`borderRadius: 16–24`), buena jerarquía tipográfica, contraste accesible y soporte automático de modo claro/oscuro con tokens de `src/theme/`.
6. **Fuera de Alcance (MVP):** No implementar autenticación, sincronización en la nube, OCR de precios, comparador funcional, gestor completo de etiquetas ni exportación CSV (solo dejar placeholders en la vista "Más").

---

## 7. Plan de Implementación por Fases (MVP)

1. **Fase 1 — Base y Datos:** Configuración de Expo Router, TypeScript estricto, `src/theme/`, esquema `expo-sqlite` (`PRAGMA foreign_keys`, migraciones, índices), stores de Zustand y layout con Bottom Bar de 4 elementos.
2. **Fase 2 — Hardware y Servicios:** Servicio de imágenes (`expo-image-manipulator` + `expo-file-system`), hooks de permisos (cámara/GPS) y utilidades (moneda, fechas, distancia Haversine, validaciones).
3. **Fase 3 — Captura Rápida (`QuickAddSheet`):** Cámara en vivo con foto opcional, alta rápida de lugar con referencia opcional y GPS, precio + unidad, chips de tags al vuelo, notas y guardado transaccional.
4. **Fase 4 — Pantalla Principal (Home):** Bento Grid, collages automáticos, alternancia *Más recientes / Más cercanos* y estado vacío.
5. **Fase 5 — Detalle del Lugar y Producto:** Cuadrícula Masonry (`@shopify/flash-list`), `PriceBadge`, edición y eliminación de lugar y producto, y lista completa de historial de precios.
6. **Fase 6 — Mapa y Vista "Más":** Pines en `react-native-maps`, tarjeta flotante y placeholders en "Más".
7. **Fase 7 — Pulido y Verificación:** Revisión de modo claro/oscuro, permisos denegados, manejo de teclado y verificación en dispositivo/emulador.

---

## 8. Criterios de Verificación

* `npx tsc --noEmit` termina sin errores ni advertencias de TypeScript.
* La app compila y corre en **Development Build (Android)** en modo offline (sin conexión).
* Flujo verificado de extremo a extremo:
  * Crear lugar con y sin GPS, con `address_reference` opcional.
  * Guardar producto **con foto** y **sin foto**, con unidad de venta y etiquetas nuevas al vuelo.
  * Editar precio varias veces y comprobar `previous_price`, `PriceBadge` (verde/rojo) e historial completo en `price_history`.
  * Editar y eliminar producto y lugar confirmando cascada en SQLite y eliminación de archivos de imagen en disco.
  * Denegar permisos de cámara y GPS sin crashes ni bloqueos.
  * Alternar tema claro/oscuro del sistema verificando legibilidad y contraste.
  * Cerrar y reabrir la app comprobando persistencia total de datos y fotos.
