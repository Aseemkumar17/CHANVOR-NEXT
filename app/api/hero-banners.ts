import { connection } from "next/server";
import { fetchActiveItems, mediaUrl } from "./storefront";

export type HeroBanner = {
  id: string;
  src: string;
  kind: "image" | "video";
};

export async function getHeroBanners(): Promise<HeroBanner[]> {
  await connection();
  try {
    const data = await fetchActiveItems("hero-banner");
    return data.flatMap((item) => {
      if (!item || typeof item !== "object") return [];
      const banner = item as Record<string, unknown>;
      if (banner.is_active !== true || typeof banner._id !== "string") return [];
      const src = mediaUrl(banner.image_video);
      if (!src) return [];
      const kind = /\.(mp4|webm|ogv|ogg|mov|m4v)$/i.test(new URL(src).pathname) ? "video" : "image";
      return [{ id: banner._id, src, kind }];
    });
  } catch (error) {
    console.error("Could not load hero banners:", error instanceof Error ? error.message : error);
    return [];
  }
}
