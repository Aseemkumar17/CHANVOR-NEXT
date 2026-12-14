"use client";

import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import styles from "./home.module.css";

export function CategoryCarousel({ children, count }: { children: ReactNode; count: number }) {
  const track = useRef<HTMLDivElement>(null);
  const trackId = useId();
  const [edges, setEdges] = useState({ start: true, end: true });

  useEffect(() => {
    const row = track.current;
    if (!row) return;

    const updateEdges = () => {
      const start = row.scrollLeft <= 1;
      const end = row.scrollWidth - row.clientWidth - row.scrollLeft <= 1;
      setEdges(current => current.start === start && current.end === end ? current : { start, end });
    };

    const resize = new ResizeObserver(updateEdges);
    resize.observe(row);
    row.addEventListener("scroll", updateEdges, { passive: true });
    updateEdges();

    return () => {
      resize.disconnect();
      row.removeEventListener("scroll", updateEdges);
    };
  }, [count]);

  function move(direction: number) {
    const row = track.current;
    if (!row || row.children.length < 2) return;

    const first = row.children[0].getBoundingClientRect();
    const second = row.children[1].getBoundingClientRect();
    row.scrollBy({ left: direction * (second.left - first.left) });
  }

  const canScroll = !edges.start || !edges.end;

  return <div className={styles.categoryCarousel}>
    <div id={trackId} className={styles.categoryTrack} ref={track}>
      {children}
    </div>
    {canScroll && <>
      <button
        type="button"
        className={`${styles.categoryArrow} ${styles.categoryPrevious}`}
        aria-controls={trackId}
        aria-label="Scroll to previous categories"
        aria-disabled={edges.start}
        onClick={() => { if (!edges.start) move(-1); }}
      />
      <button
        type="button"
        className={`${styles.categoryArrow} ${styles.categoryNext}`}
        aria-controls={trackId}
        aria-label="Scroll to next categories"
        aria-disabled={edges.end}
        onClick={() => { if (!edges.end) move(1); }}
      />
    </>}
  </div>;
}
