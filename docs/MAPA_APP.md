# Mapa de Musas (flujos + modelo de datos)

Mapa compacto para personas y para la IA. Léelo antes de explorar el repo: dice
dónde vive cada cosa sin tener que abrir todos los archivos.
Mantenlo al día cuando cambies `convex/schema.ts`, una ruta en `src/app/` o un flujo de estados.

Stack: Next.js (App Router, `src/app`) · Convex (backend y BD, `convex/`) · Clerk (auth) ·
UploadThing (fotos) · MapTiler (mapa).

## 1. Dónde está cada cosa

| Necesito… | Archivo |
|---|---|
| Tablas e índices | `convex/schema.ts` |
| Inmuebles (CRUD, publicar, pausar, sello Revisado) | `convex/listings.ts` |
| Usuarios, rol admin (`ADMIN_EMAILS` + admins nombrados en el panel), cuenta particular/realtor | `convex/users.ts`, `convex/lib/roles.ts` |
| Admin → Cuentas (rol, tipo, plan de cortesía, historial) | `convex/accounts.ts`, `src/components/admin/admin-accounts.tsx` |
| Perfil público `/<username>`, nivel Musa, cursos, reportes de perfil | `convex/profiles.ts` |
| Plan Realtor (solicitud → pago móvil → aprobación) | `convex/realtors.ts` |
| Servicio Preferencial (fotos, legal, acompañamiento) | `convex/preferential.ts` |
| Preguntas y respuestas en fichas | `convex/questions.ts` |
| Reportes de fichas y duplicados | `convex/reports.ts`, `convex/lib/duplicates.ts` |
| Notificaciones in-app | `convex/notifications.ts` |
| Favoritos | `convex/favorites.ts` |
| Webhooks internos (sync de Clerk, limpiar catálogo) | `convex/http.ts`, `src/app/api/clerk/route.ts` |
| Seed / limpiar datos | `convex/seed.ts` |
| Mi panel del usuario (Resumen, pendientes, preguntas que hice) | `convex/dashboard.ts`, `src/components/dashboard/user-*.tsx` |
| Panel admin (menú lateral + subrutas) | `src/app/admin/*`, `src/components/admin/*` (datos compartidos en `use-admin-data.ts`) |
| Asistente de publicación | `src/components/sell/publish-wizard.tsx` |

## 2. Rutas y quién las usa

```mermaid
flowchart LR
  subgraph Publico["Público (sin sesión)"]
    home["/ (home)"]
    buscar["/buscar"]
    mapa["/mapa"]
    ficha["/inmuebles/[slug]"]
    perfil["/[username]"]
    ayuda["/ayuda"]
    landing["/landing"]
    precios["/suscripciones · /preferencial"]
  end
  subgraph Cuenta["Con sesión (Clerk)"]
    publicar["/publicar (wizard)"]
    panel["/dashboard (Resumen)"]
    misInm["/dashboard/inmuebles"]
    favs["/dashboard/favoritos"]
    perfilPub["/dashboard/perfil"]
    editar["/dashboard/inmuebles/[id]"]
    mensajes["/dashboard/mensajes"]
    notifs["/dashboard/notificaciones"]
    cuenta["/dashboard/cuenta"]
    dSubs["/dashboard/suscripciones"]
    dPref["/dashboard/preferencial"]
  end
  subgraph Admin["Solo rol admin"]
    admin["/admin (resumen)"]
    adminSub["/admin/reportes · revision · inmuebles · realtors · cuentas · cuentas/[id] · preferencial · datos"]
  end
  admin --> adminSub

  home --> buscar --> ficha
  mapa --> ficha
  ficha --> perfil
  ficha -- "pregunta / reporte / favorito" --> mensajes
  panel --> misInm --> editar
  panel --> favs
  panel --> perfilPub
  publicar --> misInm
  dSubs -- "solicitud Realtor" --> admin
  dPref -- "solicitud Preferencial" --> admin
  ficha -- "reporte" --> admin
  perfil -- "reporte de perfil" --> admin
  admin -- "notificación" --> notifs
```

## 3. Modelo de datos

```mermaid
erDiagram
  users ||--o{ listings : "ownerId"
  users ||--o{ questions : "askerId"
  users ||--o{ answers : "sellerId"
  users ||--o{ favorites : "userId"
  users ||--o{ preferentialRequests : "userId"
  users ||--o{ realtorSubscriptionRequests : "userId"
  users ||--o{ notifications : "userId"
  users ||--o{ usernameAliases : "userId"
  users ||--o{ profileReports : "profileUserId / reporterId"
  users |o--o{ listingReports : "reporterId (opcional)"
  listings ||--o{ questions : "listingId"
  questions ||--o| answers : "questionId"
  listings ||--o{ favorites : "listingId"
  listings ||--o{ listingReports : "listingId"
  listings ||--o{ priceChanges : "listingId"
  listings |o--o{ preferentialRequests : "listingId (opcional)"

  users {
    string clerkId
    string email
    enum role "user | admin"
    enum accountKind "particular | realtor"
    bool realtorVerified "solo admin"
    bool isMusa "solo admin"
    string username "página pública"
    array courses
  }
  listings {
    enum status "draft | published | paused | sold"
    enum type
    enum operationType "venta | alquiler"
    string slug
    enum trustBadge "none | musas_reviewed"
    number priceUsd
    array images
    enum representation "owner | exclusive_agent"
    bool isDemo
  }
  realtorSubscriptionRequests {
    enum planKey "plan1 | plan2"
    enum billingPeriod "monthly | annual"
    enum status
    string paymentReference
    number periodEndsAt
  }
  preferentialRequests {
    array packageKeys "fotos | legal | acompanamiento"
    enum status
  }
  listingReports {
    string reason
    enum status "open | reviewed | dismissed"
  }
  profileReports {
    string reason
    enum status "open | reviewed | dismissed"
  }
  notifications {
    enum kind
    bool read
  }
```

Tablas sin dibujar los campos: `accountChanges` (historial de cambios que hace un admin sobre una cuenta), `questions`, `answers`, `favorites`, `priceChanges`
(historial de precio por ficha), `usernameAliases` (usuario viejo → redirige al nuevo).

## 4. Flujos de estado

### Ficha (`listings.status` + `trustBadge`)

Publican primero y el admin revisa después ("soft trust").

```mermaid
stateDiagram-v2
  [*] --> draft: createDraft (wizard)
  draft --> published: publishListing
  published --> paused: dueño o admin (setListingStatus)
  paused --> published: dueño reactiva
  published --> sold: vendida / alquilada (soldPriceUsd)
  state published {
    [*] --> sinRevisar
    sinRevisar --> revisado: admin setTrustBadge(musas_reviewed)
    revisado --> sinRevisar: admin quita sello
  }
```

### Plan Realtor (`realtorSubscriptionRequests.status`)

```mermaid
stateDiagram-v2
  [*] --> requested: createRequest
  requested --> payment_submitted: agente envía ref. de pago móvil
  payment_submitted --> approved: admin approvePaymentAndActivate
  payment_submitted --> payment_approved: admin updateStatus
  payment_approved --> approved: admin
  requested --> rejected: admin
  requested --> cancelled
  approved --> [*]: notificación + realtorVerified + periodEndsAt
```

`reviewing` es un estado heredado; no lo uses en código nuevo.

### Preferencial (`preferentialRequests.status`)

`requested → reviewing → assigned → in_progress → done` (o `cancelled`). El admin
coordina por WhatsApp fuera de la app; aquí solo se registra el estado.

### Reportes (fichas y perfiles)

`open → reviewed` (se actuó: p. ej. pausar ficha) o `open → dismissed`.

## 5. Reglas que no se ven en el código a simple vista

- Rol admin: fijo para los correos de `ADMIN_EMAILS` (variables de Convex) o nombrado desde Admin → Cuentas (`users.adminGrantedAt`). Se recalcula en cada login con `resolveRole` (`convex/lib/roles.ts`).
- Plan de cortesía: fila `approved` en `realtorSubscriptionRequests` con `courtesy: true`; activa el sello igual que un plan pagado.
- `realtorVerified` (persona) ≠ `musas_reviewed` (ficha). Son sellos distintos.
- `isMusa` y los cursos los marca el admin a mano en `/admin`.
- Solo venta USD en producto, aunque el schema ya admite `operationType`.
- Las fichas `isDemo` vienen del seed; "Limpiar datos" borra catálogo pero conserva cuentas.
