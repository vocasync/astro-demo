// Cloudflare Web Analytics beacon. BaseLayout emits it only when the build sets
// PUBLIC_CF_BEACON_TOKEN, which only the production deploy (deploy.yml) does, from the
// CF_BEACON_TOKEN repository secret; CI, preview and local builds carry no beacon.

export const CF_BEACON_SRC = "https://static.cloudflareinsights.com/beacon.min.js";

/**
 * Escape a value for a single-quoted HTML attribute. Double quotes stay as they are, so the
 * browser hands the beacon the JSON exactly as written.
 */
function escapeSingleQuotedAttribute(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("'", "&#39;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;");
}

/**
 * The beacon's `<script>` tag for `token`, or null when there is no token (unset, empty or
 * whitespace), in which case the page carries no analytics at all.
 */
export function cfBeaconTag(token: string | undefined): string | null {
  const trimmed = token?.trim();
  if (!trimmed) return null;
  const config = escapeSingleQuotedAttribute(JSON.stringify({ token: trimmed }));
  return `<script defer src="${CF_BEACON_SRC}" data-cf-beacon='${config}'></script>`;
}
