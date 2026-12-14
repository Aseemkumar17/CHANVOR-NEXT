import { baseUrl } from "./storefront";

export const maxUploadBytes = 5 * 1024 * 1024;

export async function uploadMedia(file: File) {
  const base = baseUrl(process.env.API_BASE_URL);
  if (!base) throw new Error("Missing backend URL");
  const key = process.env.PRODUCT_ADMIN_KEY;
  const body = new FormData();
  body.set("image", file);
  const response = await fetch(new URL("product/upload-image", base), {
    method: "POST",
    headers: key ? { "x-api-key": key } : undefined,
    body,
    cache: "no-store",
    redirect: "error",
    signal: AbortSignal.timeout(30_000),
  });
  if (!response.ok) throw new Error("Media upload failed");

  const result: unknown = await response.json();
  const path = typeof result === "string" ? result
    : result && typeof result === "object" && "path" in result ? result.path : undefined;
  if (typeof path !== "string" || !path.trim() || path.length > 2_048) {
    throw new Error("Missing media path");
  }
  return path;
}
