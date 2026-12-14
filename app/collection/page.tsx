import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { getCategories } from "../api/categories";
import { PieceGrid } from "../edit";

export const metadata: Metadata = { title: "Collection" };

type SearchParams = Promise<{ category?: string | string[] }>;

async function CollectionContent({ searchParams }: { searchParams: SearchParams }) {
  const { category: categoryId } = await searchParams;
  const categories = categoryId ? await getCategories() : null;
  const category = categories?.find(item => item.id === categoryId);

  return <>
    <div className="listing-intro">
      {categoryId
        ? <Link href="/collection" className="back">← All pieces</Link>
        : <p className="eyebrow">The Founding Edit</p>}
      <h1>{category?.title ?? "The collection"}</h1>
      {!categoryId && <p className="lead">Explore the pieces, colors and details behind the Founding Edit.</p>}
    </div>
    {categoryId && !category
      ? <p className="catalog-status">{categories ? "This category is unavailable." : "Could not load categories. Please refresh to try again."}</p>
      : <Suspense fallback={<p className="catalog-status">Loading products…</p>}><PieceGrid category={category} /></Suspense>}
  </>;
}

export default function Collection({ searchParams }: { searchParams: SearchParams }) {
  return <main id="main-content" className="section listing">
    <Suspense fallback={<p className="catalog-status">Loading the collection…</p>}>
      <CollectionContent searchParams={searchParams} />
    </Suspense>
  </main>;
}
