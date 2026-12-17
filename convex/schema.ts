import { defineSchema, defineTable } from "convex/server";
import { v } from "convex/values";
import { operationType, propertyType } from "./lib/propertyTypes";

const listingStatus = v.union(
  v.literal("draft"),
  v.literal("published"),
  v.literal("paused"),
  v.literal("sold"),
);

const preferentialStatus = v.union(
  v.literal("requested"),
  v.literal("reviewing"),
  v.literal("assigned"),
  v.literal("in_progress"),
  v.literal("done"),
  v.literal("cancelled"),
);

const packageKey = v.union(
  v.literal("fotos"),
  v.literal("legal"),
  v.literal("acompanamiento"),
);

const accountKind = v.union(v.literal("particular"), v.literal("realtor"));

const realtorPlanKey = v.union(v.literal("plan1"), v.literal("plan2"));

const realtorRequestStatus = v.union(
  v.literal("requested"),
  v.literal("reviewing"), // legacy
  v.literal("payment_submitted"),
  v.literal("payment_approved"),
  v.literal("approved"),
  v.literal("rejected"),
  v.literal("cancelled"),
);

export default defineSchema({
  users: defineTable({
    clerkId: v.string(),
    /** IDs de Clerk anteriores (p. ej. de la instancia de desarrollo) tras enlazar por correo. */
    previousClerkIds: v.optional(v.array(v.string())),
    email: v.string(),
    name: v.optional(v.string()),
    avatarUrl: v.optional(v.string()),
    /** Foto de perfil subida en Musas (UploadThing); manda sobre avatarUrl. */
    photoUrl: v.optional(v.string()),
    photoKey: v.optional(v.string()),
    role: v.union(v.literal("user"), v.literal("admin")),
    /** Admin nombrado desde el panel (los de ADMIN_EMAILS no lo necesitan). */
    adminGrantedAt: v.optional(v.number()),
    adminGrantedBy: v.optional(v.id("users")),
    /** D14: particular vs realtor. Optional until onboarding. */
    accountKind: v.optional(accountKind),
    /** D18: admin-only; never self-serve. ≠ musas_reviewed on listings. */
    realtorVerified: v.optional(v.boolean()),
    realtorVerifiedAt: v.optional(v.number()),
    realtorVerifiedBy: v.optional(v.id("users")),
    contactPhone: v.optional(v.string()),
    /** Handle or URL — shown on fichas when listing has no override. */
    contactInstagram: v.optional(v.string()),
    cityId: v.optional(v.string()),
    /** Paso 2: página pública /<username> (agentes verificados, Musas y admins). */
    username: v.optional(v.string()),
    /** true si la persona lo eligió a mano; si no, se recalcula solo. */
    usernameIsCustom: v.optional(v.boolean()),
    bio: v.optional(v.string()),
    /** Zona donde trabaja (texto libre). */
    zone: v.optional(v.string()),
    yearsExperience: v.optional(v.number()),
    /** Nivel Musa: lo marca el admin. */
    isMusa: v.optional(v.boolean()),
    musaCertifiedAt: v.optional(v.number()),
    musaCertifiedBy: v.optional(v.id("users")),
    /** Formación: la registra el admin a mano. */
    courses: v.optional(
      v.array(v.object({ name: v.string(), completedAt: v.number() })),
    ),
    createdAt: v.number(),
  })
    .index("by_clerkId", ["clerkId"])
    .index("by_email", ["email"])
    .index("by_accountKind", ["accountKind"])
    .index("by_username", ["username"]),

  listings: defineTable({
    ownerId: v.id("users"),
    status: listingStatus,
    type: propertyType,
    /** Default venta for legacy rows without field. */
    operationType: v.optional(operationType),
    cityId: v.string(),
    neighborhood: v.string(),
    title: v.string(),
    slug: v.string(),
    badge: v.optional(v.string()),
    /** Soft trust: publish first; admin later marks musas_reviewed. */
    trustBadge: v.optional(
      v.union(v.literal("none"), v.literal("musas_reviewed")),
    ),
    reviewedAt: v.optional(v.number()),
    reviewedBy: v.optional(v.id("users")),
    contactWhatsapp: v.optional(v.string()),
    /** Per-listing Instagram; falls back to owner.contactInstagram on ficha. */
    contactInstagram: v.optional(v.string()),
    lat: v.optional(v.number()),
    lng: v.optional(v.number()),
    priceUsd: v.number(),
    /** Condominio / gastos comunes USD / mes (UI: Condominio). */
    administrationUsd: v.number(),
    beds: v.number(),
    baths: v.number(),
    /** m² de construcción (0 en terrenos si solo hay lote). */
    areaM2: v.number(),
    /** m² de terreno — casas, terrenos, quintas, galpones. */
    lotM2: v.optional(v.number()),
    description: v.string(),
    features: v.array(v.string()),
    images: v.array(v.string()),
    alt: v.optional(v.string()),
    isDemo: v.optional(v.boolean()),
    /** Motivo al pausar o marcar vendida/alquilada. */
    statusReason: v.optional(v.string()),
    /** Monto de cierre USD cuando status = sold. */
    soldPriceUsd: v.optional(v.number()),
    statusChangedAt: v.optional(v.number()),
    /** Paso 2 (§10.2): quién representa el inmueble, declarado al publicar. */
    representation: v.optional(
      v.union(v.literal("owner"), v.literal("exclusive_agent")),
    ),
    exclusiveDeclaredAt: v.optional(v.number()),
    createdAt: v.number(),
    updatedAt: v.number(),
  })
    .index("by_slug", ["slug"])
    .index("by_status", ["status"])
    .index("by_owner", ["ownerId"])
    .index("by_city_status", ["cityId", "status"])
    .index("by_type_status", ["type", "status"])
    .index("by_operation_status", ["operationType", "status"]),

  questions: defineTable({
    listingId: v.id("listings"),
    askerId: v.id("users"),
    body: v.string(),
    createdAt: v.number(),
  })
    .index("by_listing", ["listingId"])
    .index("by_asker", ["askerId"]),

  answers: defineTable({
    questionId: v.id("questions"),
    sellerId: v.id("users"),
    body: v.string(),
    createdAt: v.number(),
  }).index("by_question", ["questionId"]),

  favorites: defineTable({
    userId: v.id("users"),
    listingId: v.id("listings"),
    createdAt: v.number(),
  })
    .index("by_user", ["userId"])
    .index("by_user_listing", ["userId", "listingId"])
    .index("by_listing", ["listingId"]),

  preferentialRequests: defineTable({
    userId: v.id("users"),
    listingId: v.optional(v.id("listings")),
    packageKeys: v.array(packageKey),
    notes: v.string(),
    contactPhone: v.optional(v.string()),
    contactEmail: v.optional(v.string()),
    status: preferentialStatus,
    createdAt: v.number(),
    updatedAt: v.number(),
  })
    .index("by_user", ["userId"])
    .index("by_status", ["status"]),

  /** Realtor Plan 1 intake: request → pago móvil → admin confirma → aprobado. */
  realtorSubscriptionRequests: defineTable({
    userId: v.id("users"),
    planKey: realtorPlanKey,
    /** monthly = 15; annual = 15% off. Optional for legacy rows. */
    billingPeriod: v.optional(
      v.union(v.literal("monthly"), v.literal("annual")),
    ),
    notes: v.string(),
    contactPhone: v.optional(v.string()),
    contactEmail: v.optional(v.string()),
    status: realtorRequestStatus,
    /** Referencia del pago móvil enviada por el agente. */
    paymentReference: v.optional(v.string()),
    paymentSubmittedAt: v.optional(v.number()),
    paymentApprovedAt: v.optional(v.number()),
    /** Fin del periodo pagado (mensual ≈ 30d / anual ≈ 365d desde aprobación). */
    periodEndsAt: v.optional(v.number()),
    adminNote: v.optional(v.string()),
    /** Plan regalado por un admin desde Cuentas (sin pago móvil). */
    courtesy: v.optional(v.boolean()),
    reviewedBy: v.optional(v.id("users")),
    createdAt: v.number(),
    updatedAt: v.number(),
  })
    .index("by_user", ["userId"])
    .index("by_status", ["status"]),

  /** In-app notices (ej. plan Realtor aprobado). */
  notifications: defineTable({
    userId: v.id("users"),
    title: v.string(),
    body: v.string(),
    kind: v.union(
      v.literal("realtor_payment_approved"),
      v.literal("realtor_approved"),
      v.literal("question_answered"),
      v.literal("general"),
    ),
    read: v.boolean(),
    createdAt: v.number(),
  }).index("by_user", ["userId"]),

  /** Report fake / suspicious listing (Propiedash parity, soft ops). */
  listingReports: defineTable({
    listingId: v.id("listings"),
    reporterId: v.optional(v.id("users")),
    reason: v.string(),
    details: v.optional(v.string()),
    status: v.union(
      v.literal("open"),
      v.literal("reviewed"),
      v.literal("dismissed"),
    ),
    createdAt: v.number(),
  })
    .index("by_listing", ["listingId"])
    .index("by_status", ["status"]),

  /** Paso 2 (§10.3): historial de precio de cada ficha. */
  priceChanges: defineTable({
    listingId: v.id("listings"),
    fromUsd: v.number(),
    toUsd: v.number(),
    changedAt: v.number(),
  }).index("by_listing", ["listingId"]),

  /** Usuarios anteriores → redirigen al actual (/viejo → /nuevo). */
  usernameAliases: defineTable({
    alias: v.string(),
    userId: v.id("users"),
    createdAt: v.number(),
  }).index("by_alias", ["alias"]),

  /** Paso 2: reportes de perfiles públicos (hermana de listingReports). */
  profileReports: defineTable({
    profileUserId: v.id("users"),
    reporterId: v.id("users"),
    reason: v.string(),
    details: v.optional(v.string()),
    status: v.union(
      v.literal("open"),
      v.literal("reviewed"),
      v.literal("dismissed"),
    ),
    createdAt: v.number(),
  })
    .index("by_profile", ["profileUserId"])
    .index("by_status", ["status"]),

  /** Cambios que un admin hizo sobre una cuenta (rol, tipo, plan, sellos). */
  accountChanges: defineTable({
    userId: v.id("users"),
    adminId: v.id("users"),
    action: v.union(
      v.literal("admin_granted"),
      v.literal("admin_revoked"),
      v.literal("account_kind"),
      v.literal("courtesy_plan"),
      v.literal("plan_ended"),
      v.literal("verified"),
      v.literal("musa"),
    ),
    detail: v.string(),
    createdAt: v.number(),
  }).index("by_user", ["userId"]),
});
