import { getStore } from "@netlify/blobs";
import { memorialSeeds } from "./memorial-seeds.mjs";

export function createBlobStorage(context) {
  const store = getStore({ name: "sadaqa-memorials", context });

  return {
    async getMemorial(id) {
      const existing = await store.get(id, { type: "json" });
      if (existing) return existing;
      const seed = memorialSeeds[id];
      if (!seed) return null;
      return structuredClone(seed);
    },
    async saveMemorial(id, data) {
      await store.setJSON(id, data);
    },
  };
}
