import { createError, defineHandler, getRequestHeader } from "nuxt/server";

// The body reader buffers a whole request before validation runs, so oversized ones are refused here.
// The largest valid request, a registration, is under 20 KB.
const MAX_BODY_BYTES = 64 * 1024;

export default defineHandler((event) => {
  const length = Number(getRequestHeader(event, "content-length") ?? 0);
  // A chunked body doesn't declare its size upfront
  const chunked = getRequestHeader(event, "transfer-encoding") !== undefined;

  if (chunked || !(length <= MAX_BODY_BYTES))
    throw createError({ statusCode: 413, statusMessage: "Request Too Large" });
});
