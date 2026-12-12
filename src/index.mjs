export const TWITTER_SNOWFLAKE_EPOCH_MS = 1288834974657n;
export const LEGACY_MAX_PRE_SNOWFLAKE_ID = 29700859247n;

/**
 * Extract a numeric X / Twitter status ID (and optional handle) from a raw ID or status URL.
 * Supports x.com, twitter.com, mobile.twitter.com, fxtwitter, vxtwitter, and bare numeric IDs.
 */
export function parseTweetInput(input) {
  const raw = String(input ?? "").trim();
  if (!raw) throw new Error("Empty status URL or ID");

  if (/^\d{5,22}$/.test(raw)) {
    return { statusId: raw, handle: null };
  }

  const urlMatch = raw.match(
    /(?:twitter\.com|x\.com)\/(?:i\/web\/status\/|([A-Za-z0-9_]{1,15})\/status(?:es)?\/)(\d{1,22})/i
  );
  if (urlMatch) {
    return {
      handle: urlMatch[1] ? urlMatch[1].replace(/^@/, "") : null,
      statusId: urlMatch[2],
    };
  }

  const fallbackDigits = raw.match(/status(?:es)?\/(\d{1,22})/i);
  if (fallbackDigits) {
    return { handle: null, statusId: fallbackDigits[1] };
  }

  throw new Error(`Could not extract numeric X status ID from: ${raw}`);
}

/**
 * Decode a 64-bit X / Twitter Snowflake ID into its exact UTC timestamp, datacenter ID,
 * worker ID, and per-millisecond sequence number.
 */
export function decodeSnowflake(input) {
  const { statusId, handle } = parseTweetInput(input);
  const idBig = BigInt(statusId);

  if (idBig <= LEGACY_MAX_PRE_SNOWFLAKE_ID) {
    return {
      statusId,
      handle,
      isSnowflake: false,
      note: "Pre-November-2010 sequential Twitter ID (created before Snowflake cutover on 2010-11-04).",
      unixMs: null,
      isoUtc: null,
      datacenterId: null,
      workerId: null,
      sequence: null,
    };
  }

  const unixMsBig = (idBig >> 22n) + TWITTER_SNOWFLAKE_EPOCH_MS;
  const datacenterId = Number((idBig >> 17n) & 0x1fn);
  const workerId = Number((idBig >> 12n) & 0x1fn);
  const sequence = Number(idBig & 0xfffn);
  const unixMs = Number(unixMsBig);
  const isoUtc = new Date(unixMs).toISOString();

  return {
    statusId,
    handle,
    isSnowflake: true,
    unixMs,
    isoUtc,
    datacenterId,
    workerId,
    sequence,
  };
}

/**
 * Build Wayback Machine CDX API query URLs across all 3 historical X hostnames
 * (twitter.com, x.com, mobile.twitter.com) for either a single status or a @username prefix.
 */
export function buildWaybackCdxUrls({ handle, statusId, limit = 500 } = {}) {
  const cleanHandle = handle ? String(handle).replace(/^@/, "").trim() : "";
  const hosts = ["twitter.com", "x.com", "mobile.twitter.com"];

  if (statusId) {
    const { statusId: id, handle: parsedHandle } = parseTweetInput(statusId);
    // CDX only supports a trailing "*" (prefix match), so a status URL without
    // a handle falls back to the handle-less /i/web/status/<id> form.
    const h = cleanHandle || parsedHandle || "";
    const path = h ? `${h}/status/${id}` : `i/web/status/${id}`;
    return hosts.map((host) => {
      const target = `${host}/${path}`;
      const params = new URLSearchParams({
        url: target,
        output: "json",
        fl: "timestamp,original,statuscode,mimetype,digest",
        collapse: "digest",
        limit: String(limit),
      });
      return {
        host,
        cdxUrl: `https://web.archive.org/cdx/search/cdx?${params.toString()}`,
        waybackCalendarUrl: `https://web.archive.org/web/*/${host}/${path}`,
      };
    });
  }

  if (!cleanHandle) {
    throw new Error("Provide either statusId or handle to build Wayback CDX URLs.");
  }

  return hosts.map((host) => {
    const params = new URLSearchParams({
      url: `${host}/${cleanHandle}/status/*`,
      output: "json",
      fl: "timestamp,original,statuscode,mimetype,digest",
      filter: "statuscode:200",
      collapse: "urlkey",
      limit: String(limit),
    });
    return {
      host,
      cdxUrl: `https://web.archive.org/cdx/search/cdx?${params.toString()}`,
    };
  });
}
