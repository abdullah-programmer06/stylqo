import { getStore } from "@netlify/blobs";
import fs from "node:fs";
import path from "node:path";

import adminSeed from "../../data/admin.json";
import catalogSeed from "../../data/catalog.json";
import homeSeed from "../../data/home.json";
import menusSeed from "../../data/menus.json";
import ordersSeed from "../../data/orders.json";
import pagesSeed from "../../data/pages.json";
import settingsSeed from "../../data/settings.json";

const SEED_MAP = {
  admin: adminSeed || { adminId: "rk", password: "31" },
  catalog: catalogSeed || { sections: [], categoryMap: {}, products: [] },
  home: homeSeed || { widgets: [] },
  menus: menusSeed || { mainMenu: [], footerMenu: [] },
  orders: Array.isArray(ordersSeed) ? ordersSeed : [],
  pages: pagesSeed || {},
  settings: settingsSeed || {},
  store: null,
};

const TMP_STORE_DIR = "/tmp/stylqo-store";

const JSON_HEADERS = {
  "Content-Type": "application/json; charset=utf-8",
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type",
  "Cache-Control": "no-store, no-cache, must-revalidate, max-age=0",
};

function jsonResponse(status, obj) {
  const body = typeof obj === "string" ? obj : JSON.stringify(obj);
  return new Response(body, { status, headers: JSON_HEADERS });
}

function getBlobStore() {
  try {
    return getStore({ name: "stylqo-store", consistency: "strong" });
  } catch {
    return null;
  }
}

async function readDataJson(key, fallback) {
  const store = getBlobStore();
  if (store) {
    try {
      const val = await store.get(key, { type: "json", consistency: "strong" });
      if (val !== null && val !== undefined) return val;
    } catch {}
  } else {
    try {
      const tmpPath = path.join(TMP_STORE_DIR, `${key}.json`);
      if (fs.existsSync(tmpPath)) {
        return JSON.parse(fs.readFileSync(tmpPath, "utf8").replace(/^\uFEFF/, ""));
      }
    } catch {}
  }
  return SEED_MAP[key] ?? fallback;
}

async function writeDataJson(key, obj) {
  const store = getBlobStore();
  if (store) {
    await store.setJSON(key, obj);
    return;
  }
  fs.mkdirSync(TMP_STORE_DIR, { recursive: true });
  fs.writeFileSync(path.join(TMP_STORE_DIR, `${key}.json`), JSON.stringify(obj, null, 2), "utf8");
}

function guessMediaMime(fname) {
  const ext = path.extname(fname).toLowerCase();
  if (ext === ".png") return "image/png";
  if (ext === ".webp") return "image/webp";
  if (ext === ".gif") return "image/gif";
  if (ext === ".svg") return "image/svg+xml";
  return "image/jpeg";
}

export default async (req) => {
  const method = req.method.toUpperCase();
  const url = new URL(req.url);
  let pathname = url.pathname;
  if (pathname.startsWith("/.netlify/functions/api")) {
    pathname = "/api" + pathname.slice("/.netlify/functions/api".length);
  }

  if (method === "OPTIONS") {
    return new Response(null, { status: 204, headers: JSON_HEADERS });
  }

  try {
    // Serve uploaded images persisted in Netlify Blobs (/api/media/<fname>)
    if (pathname.startsWith("/api/media/") && (method === "GET" || method === "HEAD")) {
      const fname = decodeURIComponent(pathname.slice("/api/media/".length)).replace(/[^a-zA-Z0-9_.-]/g, "");
      if (!fname) return new Response("Not found", { status: 404 });
      const store = getBlobStore();
      let buf = null;
      if (store) {
        try {
          buf = await store.get(`media/${fname}`, { type: "arrayBuffer" });
        } catch {}
      } else {
        const tmpFile = path.join(TMP_STORE_DIR, "media", fname);
        if (fs.existsSync(tmpFile)) buf = fs.readFileSync(tmpFile);
      }
      if (!buf) return new Response("Not found", { status: 404 });
      return new Response(method === "HEAD" ? null : buf, {
        status: 200,
        headers: {
          "Content-Type": guessMediaMime(fname),
          "Cache-Control": "public, max-age=31536000, immutable",
          "Access-Control-Allow-Origin": "*",
        },
      });
    }

    if (pathname === "/api/health" && method === "GET") {
      return jsonResponse(200, { ok: true, platform: "netlify", blobs: Boolean(getBlobStore()) });
    }

    // Unified Store GET Endpoint
    if (pathname === "/api/get-store" && method === "GET") {
      const storeData = await readDataJson("store", null);
      return jsonResponse(200, storeData || { empty: true });
    }

    // Legacy Storefront Data GET Endpoints (kept for compatibility)
    const getMap = {
      "/api/get-catalog": { key: "catalog", fallback: { sections: [], categoryMap: {}, products: [] } },
      "/api/get-home": { key: "home", fallback: { widgets: [] } },
      "/api/get-menus": { key: "menus", fallback: { mainMenu: [], footerMenu: [] } },
      "/api/get-pages": { key: "pages", fallback: {} },
      "/api/get-settings": { key: "settings", fallback: {} },
      "/api/get-orders": { key: "orders", fallback: [] },
    };

    if (getMap[pathname] && method === "GET") {
      const cfg = getMap[pathname];
      const data = await readDataJson(cfg.key, cfg.fallback);
      return jsonResponse(200, data);
    }

    // Parse JSON POST body cleanly
    const rawBody = method === "POST" ? await req.text() : "";
    let bodyObj = {};
    if (rawBody) {
      bodyObj = JSON.parse(rawBody);
    }

    // Admin Authentication
    if (pathname === "/api/admin-login" && method === "POST") {
      const stored = await readDataJson("admin", SEED_MAP.admin);
      const envId = typeof Netlify !== "undefined" ? Netlify.env.get("ADMIN_ID") : process.env.ADMIN_ID;
      const envPw = typeof Netlify !== "undefined" ? Netlify.env.get("ADMIN_PASSWORD") : process.env.ADMIN_PASSWORD;
      const expectedId = String(envId || stored.adminId || "rk").trim();
      const expectedPw = String(envPw || stored.password || "31");
      const inId = String(bodyObj.id ?? "").trim();
      const inPw = String(bodyObj.password ?? "");
      if (inId.toLowerCase() === expectedId.toLowerCase() && inPw === expectedPw) {
        return jsonResponse(200, { success: true, adminId: expectedId });
      }
      return jsonResponse(401, { success: false, error: "Invalid Admin ID or Password" });
    }

    if (pathname === "/api/admin-update" && method === "POST") {
      const stored = await readDataJson("admin", SEED_MAP.admin);
      if (String(bodyObj.currentPassword ?? "") !== String(stored.password ?? "31")) {
        return jsonResponse(401, { success: false, error: "Current password is incorrect" });
      }
      const nextId = String(bodyObj.newId ?? "").trim() || String(stored.adminId || "rk");
      const nextPw = String(bodyObj.newPassword ?? "") || String(stored.password || "31");
      await writeDataJson("admin", { adminId: nextId, password: nextPw });
      return jsonResponse(200, { success: true, adminId: nextId, message: "Admin credentials updated" });
    }

    // Unified Store Save Endpoint
    if (pathname === "/api/save-store" && method === "POST") {
      await writeDataJson("store", bodyObj);
      return jsonResponse(200, { success: true, message: "Store saved successfully" });
    }

    // Legacy Save Endpoints
    const saveMap = {
      "/api/save-catalog": "catalog",
      "/api/save-home": "home",
      "/api/save-menus": "menus",
      "/api/save-settings": "settings",
    };

    if (saveMap[pathname] && method === "POST") {
      await writeDataJson(saveMap[pathname], bodyObj);
      return jsonResponse(200, { success: true, message: "Saved successfully" });
    }

    // Orders Endpoints (supports full array replace, single order update, or new order prepend)
    if (pathname === "/api/save-order" && method === "POST") {
      if (Array.isArray(bodyObj)) {
        await writeDataJson("orders", bodyObj);
        return jsonResponse(200, { success: true, orders: bodyObj });
      }
      if (Array.isArray(bodyObj.orders)) {
        await writeDataJson("orders", bodyObj.orders);
        return jsonResponse(200, { success: true, orders: bodyObj.orders });
      }
      const existing = await readDataJson("orders", []);
      const arr = Array.isArray(existing) ? existing : existing ? [existing] : [];
      const orderId = String(bodyObj?.id ?? "");
      const idx = orderId ? arr.findIndex((o) => String(o?.id ?? "") === orderId) : -1;
      const updated = idx >= 0 ? arr.map((o, i) => (i === idx ? bodyObj : o)) : [bodyObj, ...arr];
      await writeDataJson("orders", updated);
      return jsonResponse(200, { success: true, order: bodyObj, orders: updated });
    }

    if (pathname === "/api/delete-order" && method === "POST") {
      const targetId = String(bodyObj.id ?? "");
      const existing = await readDataJson("orders", []);
      const arr = Array.isArray(existing) ? existing : existing ? [existing] : [];
      const updated = arr.filter((o) => String(o?.id ?? "") !== targetId);
      await writeDataJson("orders", updated);
      return jsonResponse(200, { success: true, message: "Order deleted" });
    }

    // Image Upload Endpoint (stored inside Netlify Blobs & served via /api/media/<fname>)
    if (pathname === "/api/upload-image" && method === "POST") {
      const dataUri = String(bodyObj.data || "");
      const rawName = String(bodyObj.name || `img_${Date.now()}.jpg`);
      let safeName = rawName.replace(/[^a-zA-Z0-9_.-]/g, "_").toLowerCase();
      if (!/\.(jpg|jpeg|png|webp|gif|svg)$/i.test(safeName)) safeName += ".jpg";
      const fname = `${Date.now()}_${safeName}`;
      const m = dataUri.match(/^data:image\/[^;]+;base64,(.+)$/);
      const b64 = m ? m[1] : dataUri;
      const bytes = Buffer.from(b64, "base64");

      const store = getBlobStore();
      if (store) {
        await store.set(`media/${fname}`, bytes, {
          metadata: { contentType: guessMediaMime(fname) },
        });
      } else {
        fs.mkdirSync(path.join(TMP_STORE_DIR, "media"), { recursive: true });
        fs.writeFileSync(path.join(TMP_STORE_DIR, "media", fname), bytes);
      }
      return jsonResponse(200, { success: true, url: `/api/media/${fname}` });
    }

    return jsonResponse(404, { success: false, error: "Unknown API endpoint" });
  } catch (err) {
    return jsonResponse(500, { success: false, error: err?.message || "Server error" });
  }
};
