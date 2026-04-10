import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { handleSadaqaRequest } from "./api/sadaqa-handlers.mjs";
import { createDevStorage } from "./api/storage.mjs";

const devStorage = createDevStorage();

function attachSadaqaApiMiddleware(server) {
  server.middlewares.use(async (req, res, next) => {
    const url = (req.url || "").split("?")[0];
    if (!url.startsWith("/api/")) {
      next();
      return;
    }
    try {
      const method = req.method || "GET";
      let body = null;
      if (method !== "GET" && method !== "HEAD") {
        body = await new Promise((resolve, reject) => {
          const chunks = [];
          req.on("data", (c) => chunks.push(c));
          req.on("end", () =>
            resolve(Buffer.concat(chunks).toString("utf8"))
          );
          req.on("error", reject);
        });
      }
      const result = await handleSadaqaRequest({
        pathname: url,
        method,
        body,
        storage: devStorage,
      });
      res.statusCode = result.status;
      for (const [k, v] of Object.entries(result.headers || {})) {
        res.setHeader(k, v);
      }
      res.end(result.body);
    } catch (e) {
      console.error(e);
      res.statusCode = 500;
      res.setHeader("Content-Type", "application/json");
      res.end(JSON.stringify({ error: "خطأ في الخادم" }));
    }
  });
}

function sadaqaApiDevPlugin() {
  return {
    name: "sadaqa-api-dev",
    configureServer(server) {
      attachSadaqaApiMiddleware(server);
    },
    configurePreviewServer(server) {
      attachSadaqaApiMiddleware(server);
    },
  };
}

export default defineConfig({
  plugins: [react(), sadaqaApiDevPlugin()],
  server: {
    port: 5173,
  },
});
