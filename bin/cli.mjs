#!/usr/bin/env node
import { decodeSnowflake, buildWaybackCdxUrls } from "../src/index.mjs";

const arg = process.argv[2];
if (!arg || arg === "--help" || arg === "-h") {
  console.log(`Usage:
  x-snowflake <tweet-url-or-id>     Decode 64-bit Snowflake UTC timestamp & CDX URLs
  x-snowflake @<username>           Build merged twitter.com / x.com / mobile.twitter.com CDX URLs`);
  process.exit(0);
}

if (arg.startsWith("@") && !arg.includes("/")) {
  console.log(JSON.stringify({ handle: arg.slice(1), cdxQueries: buildWaybackCdxUrls({ handle: arg }) }, null, 2));
} else {
  const decoded = decodeSnowflake(arg);
  const cdxQueries = buildWaybackCdxUrls({ handle: decoded.handle, statusId: decoded.statusId });
  console.log(JSON.stringify({ ...decoded, cdxQueries }, null, 2));
}
