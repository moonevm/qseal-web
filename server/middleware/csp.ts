import { defineHandler } from "nuxt/server";

// Strict CSP: a script runs only if it carries this response's nonce, or was loaded by one
// that does ('strict-dynamic'). server/plugins/csp.ts stamps the nonce on Nuxt's own tags.

function createNonce() {
  const bytes = crypto.getRandomValues(new Uint8Array(18));
  return btoa(String.fromCharCode(...bytes));
}

function policy(nonce: string) {
  return [
    "default-src 'self'",
    `script-src 'nonce-${nonce}' 'strict-dynamic'`,
    // Nuxt UI renders inline style attributes, which nonces can't cover
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' data: blob:",
    "font-src 'self' data:",
    // Vite's dev server pushes updates over a WebSocket
    import.meta.dev ? "connect-src 'self' ws: wss:" : "connect-src 'self'",
    "object-src 'none'",
    "base-uri 'none'",
    "form-action 'self'",
    "frame-ancestors 'none'",
  ].join("; ");
}

export default defineHandler((event) => {
  const nonce = createNonce();
  event.context.cspNonce = nonce;

  event.res.headers.set("content-security-policy", policy(nonce));
  event.res.headers.set("x-content-type-options", "nosniff");
});
