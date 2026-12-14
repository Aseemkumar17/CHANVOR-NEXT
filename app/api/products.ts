import { connection } from "next/server";
import type { Category } from "./categories";
import { fetchActiveItems, mediaUrl } from "./storefront";

export type Product = {
  id: string;
  title: string;
  description: string | null;
  price: number | null;
  images: string[];
  video: string | null;
  code: string | null;
  color: string | null;
  type: string | null;
  highlights: string[];
  style: string | null;
  fit: string | null;
  brand: string | null;
};

function text(value: unknown) {
  return typeof value === "string" ? value.trim() || null : null;
}

function normalizeProduct(item: unknown, category?: Category): Product[] {
  if (!item || typeof item !== "object") return [];
  const product = item as Record<string, unknown>;
  const id = text(product._id);
  const title = text(product.title);
  if (!id || !title || product.is_active === false) return [];

  const type = text(product.product_type);
  if (category) {
    const categoryId = text(product.category) ?? text(product.category_id);
    const matchesCategory = categoryId
      ? categoryId === category.id
      : type?.toLowerCase() === category.title.toLowerCase();
    if (!matchesCategory) return [];
  }

  const images = Array.isArray(product.product_image) ? product.product_image : [product.product_image];
  const video = text(product.product_video);
  return [{
    id,
    title,
    description: text(product.description),
    price: typeof product.price === "number" && Number.isFinite(product.price) ? product.price : null,
    images: [...new Set(images.map(mediaUrl).filter((src) => src !== null))],
    video: video && /[/.]/.test(video) ? mediaUrl(video) : null,
    code: text(product.product_code),
    color: text(product.product_color),
    type,
    highlights: Array.isArray(product.product_highlights)
      ? [...new Set(product.product_highlights.map(text).filter(value => value !== null))]
      : [],
    style: text(product.product_style),
    fit: text(product.product_fit),
    brand: text(product.product_brand),
  }];
}

export async function getProducts(category?: Category): Promise<Product[] | null> {
  await connection();
  try {
    const items = await fetchActiveItems("product", category?.id);
    return items.flatMap(item => normalizeProduct(item, category));
  } catch (error) {
    console.error("Could not load products:", error instanceof Error ? error.message : error);
    return null;
  }
}
