# x-snowflake-wayback-kit

Zero-dependency JavaScript (ESM) & CLI utility for **decoding 64-bit X (formerly Twitter) Snowflake status IDs** into millisecond-precision UTC timestamps and **building multi-hostname Wayback Machine CDX queries** across `twitter.com`, `x.com`, and `mobile.twitter.com`.

- **Interactive Browser Decoder & 4-Archive Lookup**: [Deleted Tweet Viewer & Snowflake UTC Decoder](https://deletedtweetsfinder.com/deleted-tweet-viewer)
- **GitHub Pages Standalone Reference**: [https://liuyan-wjy.github.io/x-snowflake-wayback-kit/](https://liuyan-wjy.github.io/x-snowflake-wayback-kit/)
- **Full `@username` Multi-Host Archive Diffing**: [Deleted Tweets Finder](https://deletedtweetsfinder.com/)

---

## Why Multi-Host CDX Merging Matters After 2023

Historical X status captures are fragmented across three hostnames and two rendering eras:

| Capture Era | Indexed Hostnames | Payload Structure in Web Archives |
| :--- | :--- | :--- |
| **2006 – Nov 2010** | `twitter.com`, `mobile.twitter.com` | Sequential pre-Snowflake IDs; classic server-rendered `.tweet-text` HTML |
| **Nov 2010 – Early 2023** | `twitter.com`, `mobile.twitter.com` | 64-bit Snowflake IDs (epoch `1288834974657` ms); SSR HTML + `<meta>` tags |
| **Mid 2023 – 2026+** | `twitter.com`, `x.com`, `mobile.twitter.com` | Client-rendered JavaScript App Shell; requires embedded JSON state / oEmbed / media extraction |

Searching only `x.com/<handle>/status/*` in the Wayback Machine misses pre-rebrand `twitter.com` and `mobile.twitter.com` captures. See the full [Wayback Machine Twitter Search Guide](https://deletedtweetsfinder.com/wayback-machine-twitter) and [Suspended & Deactivated Twitter Account Archive Notes](https://deletedtweetsfinder.com/deleted-twitter-account-archive) for CDX filtering edge cases.

---

## Quick Start

### 1. JavaScript / Node.js (`>= 18`)

```js
import { decodeSnowflake, buildWaybackCdxUrls } from "./src/index.mjs";

const info = decodeSnowflake("https://x.com/GoogleEarth/status/1628801643850956800");
console.log(info);
// {
//   statusId: '1628801643850956800',
//   handle: 'GoogleEarth',
//   isSnowflake: true,
//   unixMs: 1677171600130,
//   isoUtc: '2023-02-23T17:00:00.130Z',
//   datacenterId: 10,
//   workerId: 4,
//   sequence: 0
// }

const cdxTargets = buildWaybackCdxUrls({ handle: "@GoogleEarth", limit: 500 });
console.log(cdxTargets.map((t) => t.cdxUrl));
```

### 2. CLI Usage

```bash
node ./bin/cli.mjs https://x.com/GoogleEarth/status/1628801643850956800
node ./bin/cli.mjs @GoogleEarth
npm test
```

---

## 64-Bit Snowflake Bit Layout

```text
 63                                         22 21    17 16     12 11          0
+---------------------------------------------+--------+---------+-------------+
|      41-bit ms offset from Nov 4, 2010      | 5-bit  |  5-bit  |   12-bit    |
|         (epoch: 1288834974657 ms)           | DC ID  | Worker  |  Sequence   |
+---------------------------------------------+--------+---------+-------------+
```

Formula in standard JavaScript `BigInt`:

```js
const unixMs = Number((BigInt(statusId) >> 22n) + 1288834974657n);
```

## License

Released under the [MIT License](./LICENSE).
