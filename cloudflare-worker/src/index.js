const MAX_BYTES = 15 * 1024 * 1024;
const TTL_MS = 5 * 60 * 1000;
const ALLOWED_TYPES = new Set(["image/jpeg", "image/png", "image/webp", "image/heic", "image/heif"]);

function json(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" },
  });
}

function isAuthorized(request, env) {
  const supplied = request.headers.get("authorization") || "";
  return Boolean(env.UPLOAD_TOKEN) && supplied === "Bearer " + env.UPLOAD_TOKEN;
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    if (request.method === "GET" && url.pathname === "/health") {
      return json({ ok: true, service: "imagefinder-temporary-upload" });
    }

    if (request.method === "POST" && url.pathname === "/upload") {
      if (!isAuthorized(request, env)) return json({ error: "Unauthorized" }, 401);

      const type = (request.headers.get("content-type") || "").split(";")[0].trim().toLowerCase();
      if (!ALLOWED_TYPES.has(type)) return json({ error: "Unsupported image type" }, 415);

      const declaredLength = Number(request.headers.get("content-length") || 0);
      if (declaredLength > MAX_BYTES) return json({ error: "Image exceeds 15 MB limit" }, 413);

      const bytes = await request.arrayBuffer();
      if (!bytes.byteLength || bytes.byteLength > MAX_BYTES) {
        return json({ error: "Image is empty or exceeds 15 MB limit" }, 413);
      }

      const token = crypto.randomUUID() + crypto.randomUUID().replaceAll("-", "");
      const key = "tmp/" + token;
      const expiresAt = Date.now() + TTL_MS;

      await env.IMAGES.put(key, bytes, {
        httpMetadata: { contentType: type, cacheControl: "no-store, max-age=0" },
        customMetadata: { expiresAt: String(expiresAt) },
      });

      const imageUrl = url.origin + "/i/" + token;
      const yandexUrl = "https://yandex.ru/images/search?rpt=imageview&url=" + encodeURIComponent(imageUrl);

      return json({ imageUrl, yandexUrl, expiresAt: new Date(expiresAt).toISOString(), ttlSeconds: 300 });
    }

    if ((request.method === "GET" || request.method === "HEAD") && url.pathname.startsWith("/i/")) {
      const token = url.pathname.slice(3);
      if (!/^[a-f0-9-]{36}[a-f0-9]{32}$/.test(token)) return new Response("Not found", { status: 404 });

      const object = await env.IMAGES.get("tmp/" + token);
      if (!object) return new Response("Not found", { status: 404 });

      const expiresAt = Number(object.customMetadata?.expiresAt || 0);
      if (!expiresAt || Date.now() >= expiresAt) {
        await env.IMAGES.delete("tmp/" + token);
        return new Response("This temporary image link has expired", { status: 410 });
      }

      const headers = new Headers();
      object.writeHttpMetadata(headers);
      headers.set("cache-control", "no-store, max-age=0");
      headers.set("x-content-type-options", "nosniff");
      headers.set("content-length", String(object.size));
      return new Response(request.method === "HEAD" ? null : object.body, { headers });
    }

    return new Response("Not found", { status: 404 });
  },

  async scheduled(_controller, env) {
    const now = Date.now();
    let cursor;
    do {
      const page = await env.IMAGES.list({ prefix: "tmp/", cursor, limit: 1000 });
      const expired = page.objects
        .filter((object) => Number(object.customMetadata?.expiresAt || 0) <= now)
        .map((object) => object.key);
      if (expired.length) await env.IMAGES.delete(expired);
      cursor = page.truncated ? page.cursor : undefined;
    } while (cursor);
  },
};