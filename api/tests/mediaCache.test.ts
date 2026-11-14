import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { beforeAll, describe, expect, it } from "vitest";
import { Hono } from "hono";
import { MEDIA_CACHE_CONTROL, mediaCache } from "../lib/mediaCache";

// Médias de public/ : mis en cache par le navigateur, revalidés par un ETag
// tiré du contenu (un fichier remplacé sous le même nom doit être relu).

const root = fs.mkdtempSync(path.join(os.tmpdir(), "media-cache-"));
let app: Hono;

beforeAll(() => {
  fs.mkdirSync(path.join(root, "red-door-frames"));
  fs.writeFileSync(path.join(root, "red-door-frames", "00001.jpg"), "image-1");
  fs.writeFileSync(path.join(root, "clip.mp4"), "video-1");
  app = new Hono();
  app.use("*", mediaCache(root));
  app.get("*", (c) => {
    const file = path.join(root, decodeURIComponent(c.req.path));
    return fs.existsSync(file) ? c.body(fs.readFileSync(file)) : c.notFound();
  });
});

describe("cache des médias", () => {
  it("met en cache une image avec un ETag", async () => {
    const res = await app.request("/red-door-frames/00001.jpg");
    expect(res.status).toBe(200);
    expect(res.headers.get("cache-control")).toBe(MEDIA_CACHE_CONTROL);
    expect(res.headers.get("etag")).toMatch(/^"[0-9a-f]{20}"$/);
  });

  it("répond 304 sans renvoyer le fichier quand il n'a pas changé", async () => {
    const etag = (await app.request("/clip.mp4")).headers.get("etag")!;
    const res = await app.request("/clip.mp4", { headers: { "If-None-Match": etag } });
    expect(res.status).toBe(304);
    expect(await res.text()).toBe("");
  });

  it("l'ETag dépend du contenu : deux fichiers différents, deux ETag", async () => {
    const a = (await app.request("/clip.mp4")).headers.get("etag");
    const b = (await app.request("/red-door-frames/00001.jpg")).headers.get("etag");
    expect(a).not.toBe(b);
  });

  it("ne touche ni aux pages, ni à /assets/, ni à un fichier absent", async () => {
    expect((await app.request("/offres")).headers.get("etag")).toBeNull();
    expect((await app.request("/assets/x.png")).headers.get("etag")).toBeNull();
    const missing = await app.request("/absent.jpg");
    expect(missing.status).toBe(404);
    expect(missing.headers.get("cache-control")).toBeNull();
  });

  it("refuse de sortir du dossier public", async () => {
    const res = await app.request("/..%2F..%2Fetc%2Fpasswd.png");
    expect(res.headers.get("etag")).toBeNull();
  });
});
