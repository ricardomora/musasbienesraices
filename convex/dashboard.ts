import type { Doc, Id } from "./_generated/dataModel";
import { query, type QueryCtx } from "./_generated/server";
import { getAuthenticatedUser, listingMissingFields } from "./lib";
import { findActiveRealtorPlan, listUserRealtorRequests } from "./lib/realtorPlan";
import { hasPublicProfile } from "./lib/username";

/**
 * Mi panel → Resumen: todo lo que la persona necesita ver al entrar,
 * en una sola lectura (inmuebles, preguntas, plan, perfil, favoritos).
 */

const OPEN_REALTOR = new Set([
  "requested",
  "reviewing",
  "payment_submitted",
  "payment_approved",
]);

async function answerFor(ctx: QueryCtx, questionId: Id<"questions">) {
  return await ctx.db
    .query("answers")
    .withIndex("by_question", (q) => q.eq("questionId", questionId))
    .unique();
}

function profileChecklist(user: Doc<"users">, publicProfile: boolean) {
  const items = [
    { key: "photo", label: "Foto", done: !!user.photoUrl },
    { key: "phone", label: "WhatsApp", done: !!user.contactPhone?.trim() },
    { key: "instagram", label: "Instagram", done: !!user.contactInstagram?.trim() },
  ];
  if (publicProfile) {
    items.push(
      { key: "zone", label: "Zona", done: !!user.zone?.trim() },
      { key: "bio", label: "Bio", done: (user.bio?.trim().length ?? 0) >= 20 },
    );
  }
  return items;
}

export const mySummary = query({
  args: {},
  handler: async (ctx) => {
    const user = await getAuthenticatedUser(ctx);
    if (!user) return null;
    const now = Date.now();
    const publicProfile = await hasPublicProfile(ctx, user);

    // ── Mis inmuebles ──
    const listings = await ctx.db
      .query("listings")
      .withIndex("by_owner", (q) => q.eq("ownerId", user._id))
      .collect();
    const byStatus = { draft: 0, published: 0, paused: 0, sold: 0 };
    for (const l of listings) byStatus[l.status] += 1;
    const drafts = listings
      .filter((l) => l.status === "draft")
      .sort((a, b) => b.updatedAt - a.updatedAt)
      .slice(0, 3)
      .map((l) => ({
        _id: l._id,
        title: l.title.trim() || "Inmueble sin título",
        missing: listingMissingFields(l),
      }));

    // ── Preguntas recibidas sin responder + favoritos recibidos ──
    const unanswered: {
      _id: Id<"questions">;
      body: string;
      createdAt: number;
      listingTitle: string;
    }[] = [];
    let savedByOthers = 0;
    for (const l of listings) {
      const qs = await ctx.db
        .query("questions")
        .withIndex("by_listing", (q) => q.eq("listingId", l._id))
        .collect();
      for (const q of qs) {
        if (q.askerId === user._id) continue;
        if (!(await answerFor(ctx, q._id))) {
          unanswered.push({
            _id: q._id,
            body: q.body,
            createdAt: q.createdAt,
            listingTitle: l.title,
          });
        }
      }
      if (l.status === "published") {
        const favs = await ctx.db
          .query("favorites")
          .withIndex("by_listing", (q) => q.eq("listingId", l._id))
          .collect();
        savedByOthers += favs.filter((f) => f.userId !== user._id).length;
      }
    }
    unanswered.sort((a, b) => b.createdAt - a.createdAt);

    // ── Preguntas que hice ──
    const asked = await ctx.db
      .query("questions")
      .withIndex("by_asker", (q) => q.eq("askerId", user._id))
      .collect();
    let askedAnswered = 0;
    for (const q of asked) if (await answerFor(ctx, q._id)) askedAnswered += 1;

    // ── Mis favoritos y bajadas de precio ──
    const myFavs = await ctx.db
      .query("favorites")
      .withIndex("by_user", (q) => q.eq("userId", user._id))
      .collect();
    let favoritesAvailable = 0;
    let priceDrops = 0;
    for (const f of myFavs) {
      const l = await ctx.db.get(f.listingId);
      if (!l || l.status !== "published") continue;
      favoritesAvailable += 1;
      const changes = await ctx.db
        .query("priceChanges")
        .withIndex("by_listing", (q) => q.eq("listingId", l._id))
        .collect();
      if (changes.some((c) => c.changedAt > f.createdAt && c.toUsd < c.fromUsd)) {
        priceDrops += 1;
      }
    }

    // ── Plan Agente ──
    const activePlan = await findActiveRealtorPlan(ctx, user._id, now);
    const realtorRows = await listUserRealtorRequests(ctx, user._id);
    const openRequest = realtorRows.find((r) => OPEN_REALTOR.has(r.status));
    const plan =
      user.accountKind !== "realtor"
        ? null
        : {
            active: activePlan != null && user.realtorVerified === true,
            endsAt: activePlan?.periodEndsAt ?? null,
            daysLeft:
              activePlan?.periodEndsAt != null
                ? Math.max(0, Math.ceil((activePlan.periodEndsAt - now) / 86_400_000))
                : null,
            courtesy: activePlan?.courtesy === true,
            openRequestStatus: openRequest?.status ?? null,
          };

    // ── Preferencial ──
    const preferential = (
      await ctx.db
        .query("preferentialRequests")
        .withIndex("by_user", (q) => q.eq("userId", user._id))
        .collect()
    )
      .filter((r) => r.status !== "done" && r.status !== "cancelled")
      .sort((a, b) => b.updatedAt - a.updatedAt)
      .map((r) => ({
        _id: r._id,
        status: r.status,
        packageKeys: r.packageKeys,
        listingId: r.listingId ?? null,
      }));

    return {
      name: user.name ?? null,
      accountKind: user.accountKind ?? null,
      username: publicProfile ? (user.username ?? null) : null,
      publicProfile,
      profile: profileChecklist(user, publicProfile),
      listings: { ...byStatus, total: listings.length, drafts },
      unanswered: { count: unanswered.length, top: unanswered.slice(0, 3) },
      savedByOthers,
      asked: { total: asked.length, answered: askedAnswered },
      favorites: { count: favoritesAvailable, priceDrops },
      plan,
      preferential,
    };
  },
});

/** Preguntas que hice en fichas de otros, con su respuesta si la hay. */
export const myQuestions = query({
  args: {},
  handler: async (ctx) => {
    const user = await getAuthenticatedUser(ctx);
    if (!user) return [];
    const asked = await ctx.db
      .query("questions")
      .withIndex("by_asker", (q) => q.eq("askerId", user._id))
      .collect();
    const rows = await Promise.all(
      asked.map(async (q) => {
        const listing = await ctx.db.get(q.listingId);
        const answer = await answerFor(ctx, q._id);
        return {
          _id: q._id,
          body: q.body,
          createdAt: q.createdAt,
          listingTitle: listing?.title ?? "Inmueble",
          listingSlug: listing?.status === "published" ? listing.slug : null,
          answer: answer ? { body: answer.body, createdAt: answer.createdAt } : null,
        };
      }),
    );
    return rows.sort((a, b) => b.createdAt - a.createdAt);
  },
});
