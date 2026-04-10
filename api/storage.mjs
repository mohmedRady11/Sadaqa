import { memorialSeeds } from "./memorial-seeds.mjs";

/** @typedef {{ getMemorial: (id: string) => Promise<object|null>, saveMemorial: (id: string, data: object) => Promise<void> }} SadaqaStorage */

/** In-memory store for `vite` dev server (shared across requests in one process). */
export function createDevStorage() {
  const map = new Map();

  return {
    async getMemorial(id) {
      if (map.has(id)) return structuredClone(map.get(id));
      const seed = memorialSeeds[id];
      if (!seed) return null;
      const copy = structuredClone(seed);
      map.set(id, copy);
      return structuredClone(copy);
    },
    async saveMemorial(id, data) {
      map.set(id, structuredClone(data));
    },
  };
}
