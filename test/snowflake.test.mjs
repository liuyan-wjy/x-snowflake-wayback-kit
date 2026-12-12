import test from "node:test";
import assert from "node:assert/strict";
import { decodeSnowflake, buildWaybackCdxUrls } from "../src/index.mjs";

test("decodes Snowflake status URL into exact millisecond UTC timestamp", () => {
  const res = decodeSnowflake("https://x.com/GoogleEarth/status/1628801643850956800");
  assert.equal(res.isSnowflake, true);
  assert.equal(res.handle, "GoogleEarth");
  assert.equal(res.statusId, "1628801643850956800");
  assert.equal(res.isoUtc, "2023-02-23T17:00:00.130Z");
});

test("flags pre-November-2010 sequential IDs cleanly", () => {
  const res = decodeSnowflake("https://twitter.com/jack/status/20");
  assert.equal(res.isSnowflake, false);
  assert.equal(res.isoUtc, null);
});

test("builds 3-hostname Wayback CDX URLs for @username timeline scans", () => {
  const urls = buildWaybackCdxUrls({ handle: "@GoogleEarth", limit: 250 });
  assert.equal(urls.length, 3);
  assert.deepEqual(
    urls.map((u) => u.host),
    ["twitter.com", "x.com", "mobile.twitter.com"]
  );
});
