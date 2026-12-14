"use client";

import Image from "next/image";
import { useRef, useState, type TouchEvent } from "react";
import type { Product } from "./api/products";

export function ProductMedia({ product }: { product: Product }) {
  const [{ active, direction }, setSlide] = useState({ active: 0, direction: 0 });
  const start = useRef<{ x: number; y: number } | null>(null);
  const count = product.images.length + Number(Boolean(product.video));
  const index = active % Math.max(count, 1);
  const image = product.images[index];

  function move(step: number) {
    setSlide(current => ({ active: (current.active + step + count) % count, direction: step }));
  }

  function startSwipe(event: TouchEvent<HTMLDivElement>) {
    const touch = event.touches[0];
    start.current = null;
    if (event.touches.length !== 1) return;
    if (!image && touch.clientY > event.currentTarget.getBoundingClientRect().bottom - 56) return;
    start.current = { x: touch.clientX, y: touch.clientY };
  }

  function finishSwipe(event: TouchEvent<HTMLDivElement>) {
    const origin = start.current;
    start.current = null;
    if (!origin || count < 2) return;
    const touch = event.changedTouches[0];
    const dx = touch.clientX - origin.x;
    const dy = touch.clientY - origin.y;
    if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy)) move(dx < 0 ? 1 : -1);
  }

  if (!count) return <div className="photo media-placeholder">Images coming soon</div>;

  return <div className="product-media" role="group" aria-label={`${product.title} media`}>
    <div className="photo media-viewport" onTouchStart={startSwipe} onTouchEnd={finishSwipe}>
      <div key={index} className="media-slide" data-direction={direction || undefined}>
        {image ? <Image src={image} alt={`${product.title}, view ${index + 1}`} fill unoptimized />
          : <video
            className="product-video"
            aria-label={`${product.title} video`}
            src={product.video ?? undefined}
            poster={product.images[0]}
            controls
            playsInline
            preload="metadata"
          />}
      </div>
      {count > 1 && <>
        <button className="media-arrow media-arrow-prev" type="button" aria-label="Previous media" onClick={() => move(-1)} />
        <button className="media-arrow media-arrow-next" type="button" aria-label="Next media" onClick={() => move(1)} />
      </>}
    </div>
  </div>;
}
