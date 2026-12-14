export function baseUrl(value: string | undefined) {
  if (!value || !URL.canParse(value.trim())) return null;
  const url = new URL(value.trim());
  if (!["http:", "https:"].includes(url.protocol)) return null;
  url.pathname = url.pathname.replace(/\/+$/, "") + "/";
  return url;
}

export async function fetchActiveItems(
  resource: "hero-banner" | "product" | "category",
  categoryId?: string,
): Promise<unknown[]> {
  const base = baseUrl(process.env.API_BASE_URL);
  if (!base) throw new Error("API_BASE_URL is missing or invalid");

  const endpoint = new URL(resource, base);
  if (resource !== "category") endpoint.searchParams.set("is_active", "true");
  if (resource === "product" && categoryId) endpoint.searchParams.set("category", categoryId);
  const response = await fetch(endpoint, {
    cache: "no-store",
    signal: AbortSignal.timeout(5000),
  });
  if (!response.ok) throw new Error(`HTTP ${response.status}`);

  const data: unknown = await response.json();
  if (!Array.isArray(data)) throw new Error(`Expected a list of ${resource} items`);
  return data;
}

export function mediaUrl(value: unknown) {
  if (typeof value !== "string" || !value.trim()) return null;
  const base = baseUrl(process.env.IMAGE_BASE_URL);
  const path = value.trim().replace(/^\/+/, "");
  if (!base || !URL.canParse(path, base)) return null;
  const url = new URL(path, base);
  return url.origin === base.origin ? url.href : null;
}
