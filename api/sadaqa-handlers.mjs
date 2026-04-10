import { memorialSeeds } from "./memorial-seeds.mjs";

function json(data, status = 200) {
  return { status, body: JSON.stringify(data), headers: { "Content-Type": "application/json" } };
}

function parsePath(pathname) {
  const m = pathname.replace(/\/$/, "").match(/^\/api\/sadaqa\/([^/]+)(?:\/(.*))?$/);
  if (!m) return null;
  return { id: m[1], action: m[2] || "" };
}

function cloneSeed(id) {
  const seed = memorialSeeds[id];
  if (!seed) return null;
  return structuredClone(seed);
}

/**
 * @param {{ pathname: string, method: string, body: string | null, storage: import('./storage.mjs').SadaqaStorage }} opts
 */
export async function handleSadaqaRequest({ pathname, method, body, storage }) {
  const parsed = parsePath(pathname);
  if (!parsed) return json({ error: "مسار غير صالح" }, 404);

  const { id, action } = parsed;

  if (method === "GET" && action === "") {
    const data = await storage.getMemorial(id);
    if (!data) return json({ error: "الصفحة غير موجودة" }, 404);
    return json(data);
  }

  if (method === "POST" && action === "visit") {
    const data = await storage.getMemorial(id);
    if (!data) return json({ error: "الصفحة غير موجودة" }, 404);
    data.visitCount = (data.visitCount || 0) + 1;
    await storage.saveMemorial(id, data);
    return json({ ok: true, visitCount: data.visitCount });
  }

  if (method === "POST" && action === "tasbeeh") {
    let payload = {};
    try {
      payload = body ? JSON.parse(body) : {};
    } catch {
      return json({ error: "جسم غير صالح" }, 400);
    }
    const zikrKey = payload.zikrKey;
    const data = await storage.getMemorial(id);
    if (!data) return json({ error: "الصفحة غير موجودة" }, 404);
    if (!zikrKey || !data.tasbeehCounters || !(zikrKey in data.tasbeehCounters)) {
      return json({ error: "ذكر غير معروف" }, 400);
    }
    data.tasbeehCounters[zikrKey] += 1;
    data.totalHasanat = (data.totalHasanat || 0) + 1;
    await storage.saveMemorial(id, data);
    return json(data);
  }

  if (method === "POST" && action === "dua/read") {
    let payload = {};
    try {
      payload = body ? JSON.parse(body) : {};
    } catch {
      return json({ error: "جسم غير صالح" }, 400);
    }
    const duaId = payload.duaId;
    const data = await storage.getMemorial(id);
    if (!data) return json({ error: "الصفحة غير موجودة" }, 404);
    const dua = data.duas.find((d) => d.id === duaId);
    if (!dua) return json({ error: "الدعاء غير موجود" }, 404);
    dua.readCount = (dua.readCount || 0) + 1;
    await storage.saveMemorial(id, data);
    return json(dua);
  }

  if (method === "POST" && action === "dua/add") {
    let payload = {};
    try {
      payload = body ? JSON.parse(body) : {};
    } catch {
      return json({ error: "جسم غير صالح" }, 400);
    }
    const text = String(payload.text || "").trim();
    if (!text) return json({ error: "نص الدعاء مطلوب" }, 400);
    const data = await storage.getMemorial(id);
    if (!data) return json({ error: "الصفحة غير موجودة" }, 404);
    const created = {
      id: crypto.randomUUID(),
      text,
      readCount: 0,
    };
    data.duas = [created, ...(data.duas || [])];
    await storage.saveMemorial(id, data);
    return json(created);
  }

  return json({ error: "غير موجود" }, 404);
}
