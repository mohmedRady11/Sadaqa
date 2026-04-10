import { handleSadaqaRequest } from "../../api/sadaqa-handlers.mjs";
import { createBlobStorage } from "../../api/storage-netlify.mjs";

export default async (request, context) => {
  const url = new URL(request.url);
  const method = request.method;
  let body = null;
  if (method !== "GET" && method !== "HEAD") {
    body = await request.text();
  }
  const storage = createBlobStorage(context);
  const result = await handleSadaqaRequest({
    pathname: url.pathname,
    method,
    body,
    storage,
  });
  return new Response(result.body, {
    status: result.status,
    headers: result.headers,
  });
};
