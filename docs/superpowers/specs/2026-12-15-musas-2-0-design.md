# Musas 2.0: diseño

*Fecha:* 2026-12-15 · *Pedido por:* Ricardo · *Estado:* borrador para aprobación

## 0. Posicionamiento (en conversación)

Ricardo (15-dic): la realtor principal, referente en Caracas, quiere que Musas sea **una app de mujeres (musas), más sincera, con personal formado con cursos**. Competir por una porción propia del mercado, no clonar a Propiedash. "Sincera" según Ricardo = combatir tres vicios del mercado de Caracas:
1. Publicaciones repetidas del mismo inmueble.
2. Precios falsos para que el inmueble se vea económico (precio gancho).
3. Muchos realtors en la misma propiedad.

Propuestas en discusión:
- Un inmueble = una ficha: detectar duplicados al publicar.
- Precio honesto: historial de cambios visible y reporte "precio falso".
- Autorización del propietario para el asesor que publica.

**Decidido (Ricardo, 15-dic):** exclusiva. Solo publica quien tiene la autorización del propietario.

**Página propia por persona** (referente: propiedash.com/alvepirela, adaptado). Propuesta:
- Ruta: `musasbienesraices.com/<usuario>`.
- Cabecera: foto, sello, zona, años de experiencia y formación/cursos (diferenciador Musas).
- Contacto: WhatsApp, llamar, Instagram y compartir.
- Métricas honestas.
- Sus inmuebles en exclusiva con filtros.
- Reportar perfil.

**Quién tiene página (Ricardo):** las Musas (equipo) y los agentes con suscripción Realtor aprobada. Particulares: sin página.

Hoy no existe campo de usuario: el nombre sale de Clerk (nombre + apellido, `api/me/sync`). Propuesta:
- Campo `username` en `users`, generado del nombre (`maria-perez`, con sufijo si hay choque) y editable en Cuenta.
- Lista de palabras reservadas para que no choque con rutas (`admin`, `publicar`, `mapa`, ...).

### Modelo de comunidad (aprobado por Ricardo, 15-dic)

| Nivel | Quién | Cómo entra | Qué obtiene |
|---|---|---|---|
| Agente | Cualquier realtor o agencia | Paga la suscripción | Página propia y publicar en exclusiva |
| Musa | Asesoras certificadas | Cumple los cursos Musas + metas/métricas; aprueba la realtor principal | Sello ✦ Musa, prioridad en búsqueda, historias en el IG de Musas, leads de Preferencial, beneficio por invitar (un solo nivel) |
| Equipo Musas | Personal contratado | Contratación | Presta Preferencial y revisa fichas |

En la 2.0, los cursos y las metas los marca el admin a mano (sin plataforma de cursos). Las métricas exactas están por definir.

## 1. Intención

Musas Bienes Raíces (marketplace web, Venezuela, USD) terminó su beta con 6 testers. La 2.0 **no agrega nuevas líneas de negocio**: sube la calidad de lo que ya existe y suma un canal de difusión.

1. **Calidad y rendimiento:** revisar con criterio de diseño (skill `frontend-design`) cada vista, empezando por home, ficha y publicar, y corregir lo que se encuentre. Arreglar la subida de fotos lenta en el móvil.
2. **Difusión en Instagram:** cada inmueble que califique genera una historia en la cuenta de Musas con la foto, el precio, la zona y el @ del asesor. El link a Musas vive en la bio.

Referente de mercado: [Propiedash](https://propiedash.com/), pionero en Venezuela, donde arranca Musas. Ya existe un mapa de paridad (`docs/REFERENTE_PROPIEDASH_MAP.md`).

## 2. Objetivos, no-objetivos y anti-objetivos

**Objetivos**
- Una lista priorizada de hallazgos por vista, comparada con Propiedash, y los arreglos aplicados.
- El visitante en móvil ve home, mapa y ficha cargar sin sensación de bloqueo: espacio reservado con placeholder al instante y fotos del tamaño justo para su pantalla (objetivo: primera foto visible en menos de 2 s en 4G y menos de 1 MB de imágenes en la primera pantalla del home).
- Como apoyo, publicar con fotos más livianas (compresión antes de subir).
- Una historia de Instagram por cada inmueble que califique, con la regla de publicación descrita abajo.

**No-objetivos (2.0):** pasarela de pago in-app, crédito/financiamiento, directorio de agentes, conversión BCV, pixel de ads, chat en tiempo real. Todos están diferidos en los informes existentes.

**Anti-objetivos:**
- Que una ficha falsa o sin revisar salga en el Instagram de Musas.
- ~~Un rediseño que rompa los flujos que ya pasaron QA~~ → Ricardo (15-dic): Musas es un prototipo sin pruebas a fondo; **sí se acepta un rediseño** si optimiza los flujos. Posicionamiento en revisión (ver §0).
- Copiar a Propiedash: el referente marca la intención y la descubribilidad, no el volumen ni el look.

## 3. Estado actual (relevante)

- Stack: Next.js 16 (App Router; leer `node_modules/next/dist/docs/` antes de codificar, ver `AGENTS.md`) · Clerk · Convex · UploadThing · Tailwind/shadcn, tema dark neon.
- 18 vistas:
  - Públicas: `/`, `/mapa`, `/inmuebles/[slug]`, `/publicar`, `/landing`, `/ayuda`, `/preferencial`, `/suscripciones`.
  - Acceso: `/sign-in`, `/sign-up`.
  - Panel: `/dashboard/inmuebles`, `/dashboard/inmuebles/[id]`, `/dashboard/mensajes`, `/dashboard/notificaciones`, `/dashboard/preferencial`, `/dashboard/suscripciones`, `/dashboard/cuenta`.
  - Admin: `/admin`.
- **Fotos para el visitante (causa principal de la lentitud):**
  - Las fotos subidas se muestran sin optimizar: `unoptimized={current.startsWith("http")}` en `listings-grid.tsx` y `dashboard/inmuebles/page.tsx`.
  - La ficha (`convex-listing-detail.tsx`) usa `<img>` plano, incluso en las miniaturas.
  - Cada visitante descarga el original completo (hasta 8 MB por foto) aunque lo vea en una tarjeta de 300 px, y no hay placeholder mientras carga.
  - `next.config.ts` ya permite los dominios de UploadThing en `remotePatterns`, así que la optimización de Next se puede activar.
- Fotos al publicar (`src/components/sell/listing-image-upload-button.tsx`, `src/app/api/uploadthing/core.ts`):
  - El original se sube sin comprimir (hasta 8 MB).
  - No hay progreso por foto ni recuperación si la app pasa a segundo plano.
  - El copy dice "máx. 12" pero el router acepta 8 por tanda.
- Instagram del asesor ya guardado: `users.contactInstagram` y `listings.contactInstagram` (este último prevalece).
- Confianza: `users.realtorVerified` (admin), `users.role === "admin"`, `listings.trustBadge = musas_reviewed` (revisión admin, publish-first).
- Pendientes heredados que afectan la 2.0: deploy prod (env Vercel + webhook Clerk) y decisiones abiertas D10, D22, D23 y D25.

## 4. Enfoques considerados (Instagram)

| | Enfoque | Trade-off |
|---|---|---|
| A | Automática por la API de Instagram (Content Publishing, `media_type=STORIES`) | Cero toques. Requiere app Meta + revisión + cuenta profesional. El @ queda como texto (la API no admite stickers de mención ni de enlace). |
| B | Semiautomática: imagen generada + botón "Compartir en historia" para el admin | Un toque por inmueble y sin revisión de Meta. Mención real y sticker de enlace, así que el asesor recibe aviso y puede compartirla. |
| **C (elegido)** | **B ya; A después**, cuando Meta apruebe y el volumen lo justifique | Historias funcionando en días, sin bloquear la automatización. |

Elegido por Ricardo: **C**.

## 5. Decisiones tomadas

- **Cuenta que publica:** la de Musas. El link a la app va en la bio de Musas. No se conectan las cuentas de los asesores.
- **Contenido de la historia:** foto principal, precio USD, operación (venta/alquiler), zona/ciudad, @ del asesor y "link en bio".
- **Cuándo califica un inmueble:**
  - Lo publica un realtor verificado (`realtorVerified`) o un admin: califica **al publicar**.
  - Lo publica un usuario normal: califica **cuando el admin lo marca revisado** (`musas_reviewed`).
- **Orden de la revisión de vistas:** home, ficha, publicar; luego el panel del vendedor; al final marketing/ayuda, acceso y admin.

## 6. Diseño

### 6.1 Carga de imágenes para el visitante (prioridad)
- Quitar `unoptimized` de las fotos de UploadThing y servirlas con `next/image` y `sizes` correctos: tarjetas, galería de la ficha, miniaturas (~120 px) y panel. Verificar en Vercel el costo y el límite de optimización de imágenes; si no alcanza, usar un loader con miniaturas generadas al subir.
- Reservar el espacio con una relación de aspecto fija y un placeholder (shimmer o color dominante) para que nada salte ni se vea vacío. Aparición suave al cargar.
- Marcar como `priority` solo la primera imagen visible (la primera tarjeta del home y la foto principal de la ficha). El resto carga en diferido.
- En la galería de la ficha, precargar la foto siguiente al cambiar.
- Medir el antes y el después en un móvil (Lighthouse móvil + 4G simulado): peso total de imágenes y LCP en home y ficha.

### 6.1b Subida de fotos (apoyo)
- Antes de subir, en el cliente: redimensionar al lado largo de ~1920 px, convertir a WebP/JPEG con calidad ~0.8 (objetivo 300–500 KB) y corregir la orientación EXIF.
- Subir las fotos de una en una o de 2 en 2, con una miniatura y su progreso. Si una falla, reintentarla sin perder las que ya subieron.
- Guardar el borrador del wizard (campos + URLs ya subidas) para que volver a la app no reinicie nada.
- Alinear el límite real con el copy (decidir 12 y configurarlo en el router).

### 6.2 Revisión de vistas
Para cada vista, en el orden de §5:
1. Capturas en móvil (390 px) y desktop.
2. Revisión con `frontend-design` y comparación con la vista equivalente de Propiedash.
3. Hallazgos clasificados en alto, medio o bajo.

El resultado es una lista de hallazgos para que Ricardo apruebe qué se arregla. Después se arregla por tandas (una tanda = una vista). Los arreglos respetan el tema existente salvo que el hallazgo diga lo contrario.

### 6.3 Historias de Instagram (fase B)
- **Imagen:** ruta `GET /api/stories/[listingId]` que renderiza un PNG de 1080×1920 (`next/og` ImageResponse) con la plantilla de §5.
- **Cola:** tabla Convex `storyQueue` (`listingId`, `status`: pending/shared/skipped, `createdAt`, `sharedAt`, `sharedBy`). Una entrada se crea cuando el inmueble califica (§5).
- **Admin:** sección "Historias pendientes" con vista previa y estos botones:
  - "Compartir en historia": Web Share API con el archivo PNG, que en el móvil abre Instagram.
  - "Descargar" como alternativa.
  - "Copiar @asesor + link ficha".
  - "Marcar compartida" y "Omitir".
- Un inmueble se encola una sola vez. Si se pausa o se vende antes de compartirlo, la entrada pasa a skipped.

### 6.4 Historias de Instagram (fase A, posterior)
- Pasar la cuenta Musas a profesional, crear la app en Meta y pedir el permiso `instagram_business_content_publish`.
- Una acción Convex toma de la cola y publica (container `STORIES` con la URL pública del PNG, luego `media_publish`). El token se guarda en el env de Convex y se renueva.
- La misma cola y la misma plantilla. B queda como respaldo.

## 7. Restricciones
- Next 16 con cambios incompatibles: leer la doc local antes de codificar.
- Las keys de Musas no se mezclan con las de Biosite.
- Producción todavía no tiene el MVP desplegado: el deploy (Semana 0) va antes de medir nada.

## 8. Se deja al constructor
- La librería de compresión (propia con canvas o `browser-image-compression`).
- El diseño visual exacto de la plantilla de la historia, a validar con Ricardo con una muestra.
- La forma de los hallazgos (tabla en `docs/`).

## 9. Abierto (no bloquea empezar)
- ¿Quién de Musas comparte las historias en la fase B?
- ¿Límite de fotos: 12?

## 10. Paso 2: confianza y perfiles (diseño)

*Aprobado por Ricardo (15-dic).*

Decisión tomada (15-dic): exclusiva por declaración (opción C); A y B quedan en §11.

### 10.1 Perfiles y niveles
- Quién tiene página: usuarios con `realtorVerified`, Musas y admins. Particulares no.
- Datos nuevos en `users`: `username` (único, índice `by_username`); `bio`, `zone` (texto) y `yearsExperience`; `isMusa` + `musaCertifiedAt`/`musaCertifiedBy` (los marca el admin); `courses: {name, completedAt}[]` (los marca el admin).
- Usuario: se genera a partir del nombre (`maria-perez`, sufijo `-2` si existe) al aprobar el plan Realtor o al marcar Musa/admin. Editable en Cuenta (`a-z0-9-`, 3 a 30 caracteres). Palabras reservadas = rutas de primer nivel de la app (admin, publicar, mapa, inmuebles, dashboard, sign-in, sign-up, landing, ayuda, preferencial, suscripciones, api, …).
- Ruta `/[username]`: cabecera con foto, nombre, sello (Musa ✦ o Agente verificado), zona, años de experiencia y formación; botones WhatsApp, Llamar, Instagram y Compartir; métricas comprobables (exclusivas activas, vendidas/alquiladas en Musas); sus inmuebles publicados con filtro Venta/Alquiler; Reportar perfil (reusa `listingReports` con `kind: profile` o tabla hermana); 404 si no existe o no tiene página.
- Sello Musa en tarjetas y ficha. En el home, los inmuebles de Musas van primero dentro del mismo filtro.
- Admin: en la lista de usuarios, marcar/desmarcar Musa, agregar cursos y editar el usuario.
- La ficha enlaza "Representado por @usuario" a su página.

### 10.2 Exclusiva y duplicados
- Al publicar, checkbox obligatorio: agente "Tengo la exclusiva autorizada por el propietario"; particular "Soy el propietario". Se guarda `exclusiveDeclaredAt` y `representation: "owner" | "exclusive_agent"`.
- Ficha: "Exclusiva · Representado por @usuario" o "Publicado por su propietario".
- Duplicados (query Convex antes de publicar): mismo `cityId` + `type` + `operationType`, solo publicados o pausados. Con coordenadas: distancia ≤ 30 m y `areaM2` ±5 %. Sin coordenadas: mismo `neighborhood` + `areaM2` ±5 % + mismas habitaciones y baños. Si coincide, no se publica: se muestra la ficha existente con "Reclamar este inmueble", que crea un reporte `claim_duplicate` para el admin. Las fichas del propio usuario no cuentan.
- Reporte nuevo en la ficha: "El precio no es real".

### 10.3 Historial de precio
- Tabla `priceChanges` (`listingId`, `fromUsd`, `toUsd`, `changedAt`), se escribe cuando cambia `priceUsd` al editar.
- Ficha: "Bajó de $95.000 a $89.000 el 3 dic"; muestra el último cambio y "ver historial" si hay más.

### 10.4 Fuera del paso 2
Plataforma de cursos, metas automáticas, beneficio por invitar y verificación documental (ver §11).

## 11. Futuro / backlog
| Idea | Origen | Nota |
|---|---|---|
| Exclusiva con documento + revisión admin (opción A) | Paso 2, 15-dic | Subir autorización/contrato; sello "Exclusiva autorizada" tras revisión |
| Exclusiva confirmada con el propietario (opción B) | Paso 2, 15-dic | Una Musa del equipo llama o escribe al propietario |
| Plataforma de cursos en la app | Modelo Musa | Hoy el admin marca los cursos a mano |
| Metas/métricas automáticas para ser Musa | Modelo Musa | Pendiente definir métricas con la realtor |
| Beneficio por invitar (un nivel) | Modelo Musa | Requiere códigos de invitación |
| Canales de asesoría, red de apoyo, eventos | Propuesta de valor | Ver doc de propuesta de valor |
| Historias de Instagram por API (fase A) | Paso 4 | Tras aprobación de Meta |
| Base de datos de desarrollo separada de producción | 15-dic | Antes de abrir al público |
