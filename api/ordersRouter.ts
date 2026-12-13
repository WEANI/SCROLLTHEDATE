import { z } from "zod";
import { TRPCError } from "@trpc/server";
import { nanoid } from "nanoid";
import { adminQuery, authedQuery, createRouter, publicQuery } from "./middleware";
import {
  computeAmount,
  createOrder,
  createProject,
  findAllOrders,
  findOrderById,
  findOrderByStripeRef,
  findOrdersByUser,
  updateOrderPaymentStatus,
} from "./queries/orders";
import { actorOf, logAudit } from "./queries/helpers";
import { createGuestUser, findUserByEmail } from "./queries/users";
import { stripe, isStripeConfigured } from "./lib/stripe";
import { allowRequest, clientIp } from "./lib/rateLimit";
import { getSaveTheDateTemplate } from "../contracts/saveTheDateTemplates";
import { fulfillPaidOrder } from "./webhooks/stripe";

export const productEnum = z.enum(["FAIRE_PART", "SAVE_THE_DATE"]);
/**
 * Commande "sur un modèle" (Red Door…) — prix fixe, volontairement
 * indépendant de `site_settings.products` (149 € "sur mesure") : formule
 * distincte, pas une variante du même produit. Cf. contracts/prices.ts.
 */
export { TEMPLATE_PRICE_CENTS } from "../contracts/prices";
import { TEMPLATE_PRICE_CENTS } from "../contracts/prices";
export const projectStatusEnum = z.enum([
  "ONBOARDING",
  "QUESTIONNAIRE",
  "SCENARIOS",
  "PRODUCTION",
  "REVIEW",
  "DELIVERED",
]);
export const templateEnum = z.enum(["editorial", "cinema", "minimal"]);

function slugify(text: string) {
  return text
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60);
}

const checkoutInput = z.object({
  items: z
    .array(
      z.object({
        product: productEnum,
        optionIds: z.array(z.string()).default([]),
        // Commande "sur un modèle" (cf. contracts/saveTheDateTemplates.ts)
        // plutôt que "sur mesure" — le webhook Stripe s'en sert pour
        // livrer CE projet instantanément une fois le paiement
        // confirmé (cf. api/webhooks/stripe.ts), indépendamment des
        // autres lignes du même panier.
        templateSlug: z.string().min(1).max(100).optional(),
      }),
    )
    .min(1)
    .max(4),
  // Informations partagées par tout le panier — un seul couple, un
  // seul mariage, quel que soit le nombre de produits achetés en même
  // temps.
  names: z.string().max(255).optional(), // ex. "Anna & Théo"
  weddingDate: z.coerce.date().optional(),
  venue: z.string().max(500).optional(),
  // Obligatoire pour un acheteur non connecté (checkout invité) :
  // c'est l'adresse à laquelle le compte sera créé après paiement.
  // Ignoré si l'appelant est déjà authentifié — son compte fait foi.
  email: z.string().email().max(320).optional(),
});

type CheckoutInput = z.infer<typeof checkoutInput>;
type OrderUser = NonNullable<Awaited<ReturnType<typeof findUserByEmail>>>;
type PricedItem = CheckoutInput["items"][number] & Awaited<ReturnType<typeof computeAmount>>;

function assertTemplatesExist(items: CheckoutInput["items"]) {
  for (const item of items) {
    if (item.templateSlug) {
      if (item.product !== "SAVE_THE_DATE" || !getSaveTheDateTemplate(item.templateSlug)) {
        throw new TRPCError({ code: "BAD_REQUEST", message: "Ce modèle n'existe pas." });
      }
    }
  }
}

/**
 * Acheteur non connecté (checkout invité) : une ligne `users` créée à la volée,
 * sans compte Supabase Auth — celui-ci n'est créé qu'après paiement confirmé,
 * cf. webhooks/stripe.ts.
 */
async function resolveGuest(rawEmail: string | undefined, names: string | undefined) {
  const email = rawEmail?.trim().toLowerCase();
  if (!email) {
    throw new TRPCError({
      code: "BAD_REQUEST",
      message: "Une adresse email est nécessaire pour finaliser la commande.",
    });
  }
  const existing = await findUserByEmail(email);
  if (existing?.authUserId || existing?.role === "admin") {
    // Un vrai compte existe déjà pour cette adresse : laisser commander
    // en invité reviendrait à offrir l'accès à l'espace d'autrui à
    // quiconque connaît son email. Même refus pour une ligne admin
    // sans compte (ex. admin fictif du seed de démo) : le webhook la
    // rattacherait au nouveau compte, qui deviendrait administrateur.
    throw new TRPCError({
      code: "CONFLICT",
      message:
        "Un compte existe déjà avec cette adresse. Connectez-vous pour finaliser votre commande.",
    });
  }
  // `existing` sans authUserId = invité déjà passé par ici (paiement
  // abandonné, puis nouvelle tentative) : on réutilise sa ligne.
  const user: OrderUser = existing ?? (await createGuestUser({ email, name: names ?? null }));
  return { user, createdGuest: !existing };
}

async function createOrderWithProjects({
  user,
  createdGuest,
  actor,
  items,
  totalAmountCents,
  stripeRef,
  input,
}: {
  user: OrderUser;
  createdGuest: boolean;
  actor: OrderUser;
  items: PricedItem[];
  totalAmountCents: number;
  stripeRef: string;
  input: CheckoutInput;
}) {
    // UNE seule commande pour tout le panier (cf. échange du 23/09/2026 —
    // "1 seule commande avec 2 projets") : le produit/les options ne
    // vivent plus sur `orders`, juste le montant total et l'état du
    // paiement. Chaque ligne du panier devient SON PROPRE projet,
    // rattaché à cette même commande.
    const orderId = await createOrder({
      userId: user.id,
      amountCents: totalAmountCents,
      paymentStatus: "pending",
      stripeRef,
    });

    const projectIds: number[] = [];
    const slugBase = slugify(input.names ?? user.name ?? "projet") || "projet";
    for (const item of items) {
      const projectId = await createProject({
        orderId,
        userId: user.id,
        status: "ONBOARDING",
        slug: `${slugBase}-${nanoid(6).toLowerCase()}`,
        weddingDate: input.weddingDate ?? null,
        venue: input.venue ?? null,
        progress: 5,
        product: item.product,
        options: item.options,
        amountCents: item.amountCents,
        templateSlug: item.templateSlug ?? null,
      });
      if (createdGuest) {
        await logAudit(projectId, "system", "user.guest_created", {
          userId: user.id,
        });
        createdGuest = false; // une seule fois, pas par ligne de panier
      }
      await logAudit(projectId, actorOf(actor), "order.created", {
        orderId,
        product: item.product,
        amountCents: item.amountCents,
        options: item.optionIds,
      });
      await logAudit(projectId, "system", "project.created", { orderId });
      projectIds.push(projectId);
    }

  return { orderId, projectIds };
}

export const ordersRouter = createRouter({
  // Crée un PaymentIntent Stripe RÉEL (mode test tant que STRIPE_SECRET_KEY
  // est une clé sk_test_) + UNE commande "pending" + UN projet associé PAR
  // LIGNE DU PANIER (`items`, cf. src/cart/CartContext.tsx côté frontend) —
  // un panier à 2 produits crée donc 2 `orders` + 2 `projects`, partageant
  // un seul PaymentIntent (cf. doc de `orders.stripeRef`, db/schema.ts) :
  // aucune nouvelle table "panier" nécessaire, le panier n'existe QUE côté
  // frontend, jamais persisté tant qu'il n'est pas payé.
  // Le paiement n'est confirmé — commandes → "paid", email(s) de
  // confirmation — que par le webhook Stripe (api/webhooks/stripe.ts),
  // jamais ici : cette mutation ne fait que PRÉPARER le paiement, elle ne
  // l'exécute pas. `clientSecret` sert au frontend à monter Stripe Elements
  // et à confirmer le paiement directement avec Stripe, sans jamais faire
  // transiter les données de carte par nos serveurs.
  createCheckout: publicQuery
    .input(checkoutInput)
    .mutation(async ({ ctx, input }) => {
      if (!isStripeConfigured() || !stripe) {
        throw new TRPCError({
          code: "PRECONDITION_FAILED",
          message:
            "Le paiement en ligne n'est pas encore configuré. Contactez-nous pour finaliser votre commande.",
        });
      }

      assertTemplatesExist(input.items);

      // Procédure publique depuis le passage au checkout invité : sans compte
      // obligatoire, plus rien n'empêchait d'enchaîner les PaymentIntents.
      if (!allowRequest(`checkout:${clientIp(ctx.req.headers)}`, 10, 60_000)) {
        throw new TRPCError({
          code: "TOO_MANY_REQUESTS",
          message: "Trop de tentatives. Patientez une minute avant de réessayer.",
        });
      }

      // Utilisateur de la commande : le compte connecté, ou une ligne `users`
      // créée à la volée pour l'invité (cf. resolveGuest).
      let user: OrderUser | null | undefined = ctx.user;
      let createdGuest = false;
      if (!user) ({ user, createdGuest } = await resolveGuest(input.email, input.names));

      // Montant de chaque ligne : "sur un modèle" = prix fixe, aucune option
      // — cf. doc de TEMPLATE_PRICE_CENTS. Sinon, prix/options habituels
      // pilotés depuis Réglages → Produits & prix. Le montant du
      // PaymentIntent est la somme de toutes les lignes.
      const resolvedItems = await Promise.all(
        input.items.map(async (item) => {
          const { amountCents, options } = item.templateSlug
            ? { amountCents: TEMPLATE_PRICE_CENTS, options: [] }
            : await computeAmount(item.product, item.optionIds);
          return { ...item, amountCents, options };
        }),
      );
      const totalAmountCents = resolvedItems.reduce((sum, i) => sum + i.amountCents, 0);

      const paymentIntent = await stripe.paymentIntents.create({
        amount: totalAmountCents,
        currency: "eur",
        // Carte uniquement : `automatic_payment_methods: { enabled: true }`
        // faisait apparaître tous les moyens de paiement activés sur le
        // compte Stripe (Klarna, Bancontact, Amazon Pay, MB WAY…), avec
        // Klarna pré-sélectionné par défaut au lieu de la carte — jamais
        // voulu pour ce produit. Si un autre moyen de paiement est
        // souhaité un jour, l'ajouter explicitement ici plutôt que de
        // rouvrir la liste automatique.
        payment_method_types: ["card"],
        metadata: {
          userId: String(user.id),
          names: input.names ?? "",
          itemCount: String(resolvedItems.length),
        },
      });

      const { orderId, projectIds } = await createOrderWithProjects({
        user,
        createdGuest,
        actor: user,
        items: resolvedItems,
        totalAmountCents,
        stripeRef: paymentIntent.id,
        input,
      });

      return {
        orderId,
        projectIds,
        amountCents: totalAmountCents,
        clientSecret: paymentIntent.client_secret,
      };
    }),

  /**
   * Commande test de l'admin : même parcours qu'une vraie commande (compte
   * client à l'email saisi, livraison des modèles, email de confirmation,
   * page Merci), sans passer par Stripe. Enregistrée à 0 € — le chiffre
   * d'affaires de l'admin n'en est pas faussé — et reconnaissable à sa
   * référence de paiement `test_…`.
   */
  createTestOrder: adminQuery.input(checkoutInput).mutation(async ({ ctx, input }) => {
    assertTemplatesExist(input.items);
    const { user, createdGuest } = await resolveGuest(input.email, input.names);
    const items = await Promise.all(
      input.items.map(async (item) => {
        const { options } = item.templateSlug ? { options: [] } : await computeAmount(item.product, item.optionIds);
        return { ...item, amountCents: 0, options };
      }),
    );
    const stripeRef = `test_${nanoid(16)}`;
    const { orderId, projectIds } = await createOrderWithProjects({
      user,
      createdGuest,
      actor: ctx.user,
      items,
      totalAmountCents: 0,
      stripeRef,
      input,
    });
    for (const projectId of projectIds) {
      await logAudit(projectId, actorOf(ctx.user), "order.test", { orderId });
    }
    const order = await findOrderByStripeRef(stripeRef);
    if (!order) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });
    await fulfillPaidOrder(order, { paymentRef: stripeRef, names: input.names ?? "" });
    return { orderId, projectIds };
  }),

  myOrders: authedQuery.query(({ ctx }) => findOrdersByUser(ctx.user.id)),

  adminList: adminQuery.query(() => findAllOrders()),

  adminUpdateStatus: adminQuery
    .input(
      z.object({
        orderId: z.number().int().positive(),
        paymentStatus: z.enum(["pending", "paid", "failed", "refunded"]),
      }),
    )
    .mutation(async ({ ctx, input }) => {
      const order = await findOrderById(input.orderId);
      if (!order) throw new TRPCError({ code: "NOT_FOUND" });
      await updateOrderPaymentStatus(input.orderId, input.paymentStatus);
      for (const project of order.projects) {
        await logAudit(
          project.id,
          actorOf(ctx.user),
          "order.payment_status_changed",
          { orderId: input.orderId, paymentStatus: input.paymentStatus },
        );
      }
      return { success: true };
    }),
});
