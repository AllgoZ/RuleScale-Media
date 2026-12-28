import { createHash, createHmac } from "node:crypto";

/** Short-lived signed links for the private Cloudflare R2 bucket (S3-compatible, AWS
 * Signature v4 in the query string). Server only. */

export type S3Target = {
  host: string;
  /** Path starting with "/", not yet URI-encoded. */
  path: string;
  region: string;
  accessKeyId: string;
  secretAccessKey: string;
};

const encode = (value: string) =>
  encodeURIComponent(value).replace(/[!'()*]/g, (char) => `%${char.charCodeAt(0).toString(16).toUpperCase()}`);
const sha256 = (value: string) => createHash("sha256").update(value).digest("hex");
const hmac = (key: string | Buffer, value: string) => createHmac("sha256", key).update(value).digest();

export function presignS3Url(
  method: "GET" | "PUT",
  target: S3Target,
  expiresSeconds: number,
  query: Record<string, string> = {},
  now = new Date()
) {
  const amzDate = now.toISOString().replace(/[-:]|\.\d{3}/g, "");
  const date = amzDate.slice(0, 8);
  const scope = `${date}/${target.region}/s3/aws4_request`;
  const path = target.path.split("/").map(encode).join("/");
  const params: Record<string, string> = {
    ...query,
    "X-Amz-Algorithm": "AWS4-HMAC-SHA256",
    "X-Amz-Credential": `${target.accessKeyId}/${scope}`,
    "X-Amz-Date": amzDate,
    "X-Amz-Expires": String(expiresSeconds),
    "X-Amz-SignedHeaders": "host",
  };
  const search = Object.keys(params)
    .sort()
    .map((key) => `${encode(key)}=${encode(params[key])}`)
    .join("&");
  const request = [method, path, search, `host:${target.host}\n`, "host", "UNSIGNED-PAYLOAD"].join("\n");
  const toSign = ["AWS4-HMAC-SHA256", amzDate, scope, sha256(request)].join("\n");
  const key = hmac(hmac(hmac(hmac(`AWS4${target.secretAccessKey}`, date), target.region), "s3"), "aws4_request");
  const signature = createHmac("sha256", key).update(toSign).digest("hex");
  return `https://${target.host}${path}?${search}&X-Amz-Signature=${signature}`;
}

/** The bucket's S3 host, from R2_ENDPOINT (as Cloudflare shows it) or R2_ACCOUNT_ID. */
function r2Host() {
  const endpoint = process.env.R2_ENDPOINT?.trim();
  if (endpoint) return URL.canParse(endpoint) ? new URL(endpoint).host : null;
  const accountId = process.env.R2_ACCOUNT_ID?.trim();
  return accountId ? `${accountId}.r2.cloudflarestorage.com` : null;
}

/** A signed URL for one object in the shop bucket, or null when R2 is not configured. */
export function presignShopFile(
  method: "GET" | "PUT",
  objectKey: string,
  expiresSeconds: number,
  query?: Record<string, string>
) {
  const host = r2Host();
  const accessKeyId = process.env.R2_ACCESS_KEY_ID;
  const secretAccessKey = process.env.R2_SECRET_ACCESS_KEY;
  const bucket = process.env.R2_BUCKET;
  if (!host || !accessKeyId || !secretAccessKey || !bucket) return null;
  return presignS3Url(
    method,
    {
      host,
      path: `/${bucket}/${objectKey}`,
      region: "auto",
      accessKeyId,
      secretAccessKey,
    },
    expiresSeconds,
    query
  );
}

export function r2Configured() {
  return presignShopFile("GET", "check", 1) !== null;
}
