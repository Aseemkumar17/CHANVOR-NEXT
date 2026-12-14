import Link from "next/link";
import type { Category } from "./api/categories";
import { getProducts } from "./api/products";
import { ProductMedia } from "./product-media";
export { ProductMedia } from "./product-media";

const priceFormat = new Intl.NumberFormat("en", { maximumFractionDigits: 2 });

export function ProductPrice({ price }: { price: number | null }) {
  return price !== null && <p className="product-price">Price <span>{priceFormat.format(price)}</span></p>;
}

export async function PieceGrid({ limit, category }: { limit?: number; category?: Category }) {
  const products = await getProducts(category);
  if (!products) return <p className="catalog-status">The collection couldn’t load. Please refresh to try again.</p>;
  if (!products.length) return <p className="catalog-status">
    {category ? "There are no products in this category yet." : "The collection is currently empty."}
  </p>;

  return <div className="pieces">
    {products.slice(0, limit).map(product => <article className="piece" key={product.id}>
      <ProductMedia product={product} />
      <div className="piece-info">
        {(product.type || product.color) && <p>{[product.type, product.color].filter(Boolean).join(" · ")}</p>}
        <h3><Link href={`/collection/${encodeURIComponent(product.id)}`}>{product.title}</Link></h3>
        <ProductPrice price={product.price} />
      </div>
    </article>)}
  </div>;
}
