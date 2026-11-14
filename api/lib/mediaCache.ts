import { createHash } from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import type { MiddlewareHandler } from "hono";

const MEDIA = /\.(mp4|webm|jpe?g|png|webp|avif|gif|svg|ico|woff2?)$/i;

/**
 * Un jour sans redemander, puis une semaine où le navigateur affiche sa copie
 * tout en la revalidant en arrière-plan (304 si inchangée, grâce à l'ETag).
 */
export const MEDIA_CACHE_CONTROL = "public, max-age=86400, stale-while-revalidate=604800";

/**
 * Cache des médias de public/ (vidéos, images, séquences de frames des
 * montages) — servis jusqu'au 14/11/2026 sans Cache-Control, ni ETag, ni
 * Last-Modified : chaque visite retéléchargeait tout, dont les 160 à 530
 * images de chaque hero scrubbable.
 *
 * Leur nom ne change pas quand le fichier change (contrairement à /assets/),
 * d'où une durée courte + un ETag tiré du CONTENU (pas de la date du
 * fichier, réécrite à chaque déploiement : tout serait retéléchargé après
 * chaque mise en ligne). Calculé à la première demande, gardé en mémoire.
 */
export function mediaCache(root: string): MiddlewareHandler {
  const base = path.resolve(root);
  const etags = new Map<string, Promise<string | null>>();

  const etagFor = (file: string) => {
    let p = etags.get(file);
    if (!p) {
      p = new Promise<string | null>((resolve) => {
        const hash = createHash("sha1");
        fs.createReadStream(file)
          .on("data", (chunk) => hash.update(chunk))
          .on("end", () => resolve(`"${hash.digest("hex").slice(0, 20)}"`))
          .on("error", () => resolve(null));
      });
      etags.set(file, p);
    }
    return p;
  };

  return async (c, next) => {
    const method = c.req.method;
    if ((method !== "GET" && method !== "HEAD") || !MEDIA.test(c.req.path) || c.req.path.startsWith("/assets/")) {
      return next();
    }
    let rel: string;
    try {
      rel = decodeURIComponent(c.req.path);
    } catch {
      return next();
    }
    const file = path.join(base, rel);
    if (!file.startsWith(base + path.sep)) return next();
    const etag = await etagFor(file);
    if (!etag) {
      etags.delete(file);
      return next();
    }
    if (!c.req.header("range") && c.req.header("if-none-match") === etag) {
      return c.body(null, 304, { ETag: etag, "Cache-Control": MEDIA_CACHE_CONTROL });
    }
    await next();
    if (c.res.status === 200 || c.res.status === 206) {
      c.res.headers.set("ETag", etag);
      c.res.headers.set("Cache-Control", MEDIA_CACHE_CONTROL);
    }
  };
}
