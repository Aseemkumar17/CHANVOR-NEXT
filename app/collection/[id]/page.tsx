import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { getProducts } from "../../api/products";
import { ProductMedia, ProductPrice } from "../../edit";

type Props = { params: Promise<{ id: string }> };

async function ProductDetails({ params }: Props) {
  const { id } = await params;
  const products = await getProducts();
  if (!products) return <p className="catalog-status">This piece couldn’t load. Please refresh to try again.</p>;
  const product = products.find(item => item.id === id);
  if (!product) notFound();

  const details = [
    ["Color", product.color],
    ["Style", product.style],
    ["Fit", product.fit],
    ["Brand", product.brand],
    ["Product code", product.code],
  ].filter(([, value]) => value);

  return <div className="product">
    <ProductMedia product={product} />
    <div className="product-copy">
      {product.type && <p className="eyebrow">{product.type}</p>}
      <h1>{product.title}</h1>
      <ProductPrice price={product.price} />
      {product.description && <p className="lead">{product.description}</p>}
      {details.length > 0 && <dl>
        {details.map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}
      </dl>}
      {product.highlights.length > 0 && <section className="product-highlights">
        <h2>Product highlights</h2>
        <ul>{product.highlights.map(highlight => <li key={highlight}>{highlight}</li>)}</ul>
      </section>}
    </div>
  </div>;
}

export default function ProductPage({ params }: Props) {
  return <main id="main-content" className="section product-page">
    <Link className="back" href="/collection"><span aria-hidden="true">←</span> All pieces</Link>
    <Suspense fallback={<p className="catalog-status">Loading this piece…</p>}>
      <ProductDetails params={params} />
    </Suspense>
  </main>;
}
