import { connection } from "next/server";
import { fetchActiveItems, mediaUrl } from "./storefront";

export type Category = {
  id: string;
  title: string;
  image: string | null;
};

export async function getCategories(): Promise<Category[] | null> {
  await connection();
  try {
    const data = await fetchActiveItems("category");
    return data.flatMap(item => {
      if (!item || typeof item !== "object") return [];
      const { _id, title, image, is_active } = item as Record<string, unknown>;
      if (is_active !== true || typeof _id !== "string" || !_id.trim() ||
        typeof title !== "string" || !title.trim()) return [];

      return [{ id: _id.trim(), title: title.trim(), image: mediaUrl(image) }];
    });
  } catch (error) {
    console.error("Could not load categories:", error instanceof Error ? error.message : error);
    return null;
  }
}
