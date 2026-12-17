import { describe, expect, test } from "bun:test";
import { CF_BEACON_SRC, cfBeaconTag } from "./cf-beacon";

describe("cfBeaconTag", () => {
  test("emits nothing without a token", () => {
    expect(cfBeaconTag(undefined)).toBeNull();
    expect(cfBeaconTag("")).toBeNull();
    expect(cfBeaconTag("   ")).toBeNull();
  });

  test("emits the Cloudflare Web Analytics beacon with the token", () => {
    const tag = cfBeaconTag("0123456789abcdef0123456789abcdef");
    expect(tag).toBe(
      `<script defer src="${CF_BEACON_SRC}" data-cf-beacon='{"token":"0123456789abcdef0123456789abcdef"}'></script>`,
    );
    expect(CF_BEACON_SRC).toBe("https://static.cloudflareinsights.com/beacon.min.js");
  });

  test("trims the token", () => {
    expect(cfBeaconTag("  abc\n")).toContain(`data-cf-beacon='{"token":"abc"}'`);
  });

  test("escapes characters that would break out of the attribute", () => {
    const tag = cfBeaconTag(`a'b&c<d`);
    expect(tag).toContain(`data-cf-beacon='{"token":"a&#39;b&amp;c&lt;d"}'`);
  });
});
