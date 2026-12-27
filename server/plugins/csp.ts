import { useServerHooks } from "nuxt/server";

// Stamps the nonce from server/middleware/csp.ts on Nuxt's own head and closing-body tags.
// The rendered app HTML is never stamped, so a <script> that slips into page content stays blocked.
const TAG_WITHOUT_NONCE = /<(script|link)\b(?![^>]*\snonce=)/g;

// Project plugins load after module plugins, so this hook runs after any tags modules add
export default () => {
  useServerHooks().hook("render:html", (html, { event }) => {
    const nonce = event.context.cspNonce;
    if (typeof nonce !== "string") return;

    const stamp = (chunk: string) => chunk.replace(TAG_WITHOUT_NONCE, `<$1 nonce="${nonce}"`);
    html.head = html.head.map(stamp);
    html.bodyAppend = html.bodyAppend.map(stamp);
  });
};
