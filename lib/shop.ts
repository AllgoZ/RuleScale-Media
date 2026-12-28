/** Shop helpers shared by the admin fields, getters and pages. */

export const SHOP_SLUG_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

/** Paid files live in the private bucket under this prefix. */
export const SHOP_FILE_PREFIX = "products/";

export const POLICIES = [
  { slug: "terms", field: "terms", title: "Terms and conditions" },
  { slug: "privacy", field: "privacy", title: "Privacy policy" },
  { slug: "refunds", field: "refunds", title: "Refunds and cancellations" },
  { slug: "shipping", field: "shipping", title: "Shipping and delivery" },
] as const;

export function formatPrice(rupees: number) {
  return `₹${rupees.toLocaleString("en-IN")}`;
}

export function formatBytes(bytes: number) {
  if (bytes >= 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  return `${Math.max(1, Math.round(bytes / 1024))} KB`;
}

export function fileExtension(fileName: string) {
  const dot = fileName.lastIndexOf(".");
  return dot > 0 ? fileName.slice(dot + 1).toUpperCase() : "FILE";
}

/** A 10-digit Indian mobile number from what the buyer typed, or null. */
export function normalizePhone(value: string) {
  const digits = value.replace(/\D/g, "").replace(/^(91|0)(?=\d{10}$)/, "");
  return /^[6-9]\d{9}$/.test(digits) ? digits : null;
}

/** Access IDs look like RS-7K4M-9QXD. Letters that read like digits are left out. */
export const ACCESS_ID_ALPHABET = "23456789ABCDEFGHJKMNPQRSTVWXYZ";

export function normalizeAccessId(value: string) {
  const body = value.toUpperCase().replace(/[^A-Z0-9]/g, "").replace(/^RS(?=.{8}$)/, "");
  return body.length === 8 ? `RS-${body.slice(0, 4)}-${body.slice(4)}` : null;
}

/** True for a JSON request sent by one of our own pages. Stops another website from posting a
 * form that would replace a buyer's remembered-device cookie. */
export function isOwnJsonRequest(request: Request) {
  const origin = request.headers.get("origin");
  const host = request.headers.get("x-forwarded-host") ?? request.headers.get("host");
  return Boolean(
    origin &&
      URL.canParse(origin) &&
      new URL(origin).host === host &&
      request.headers.get("content-type")?.startsWith("application/json")
  );
}

export type LibraryOrder = {
  accessId: string;
  productName: string;
  productSlug: string | null;
  files: { id: string; label: string; type: string; size: number | null }[];
};
