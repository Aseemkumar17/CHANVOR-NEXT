"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import type { HeroBanner } from "./api/hero-banners";

export default function HeroMedia({ slides }: { slides: HeroBanner[] }) {
  const count = slides.length;
  const [active, setActive] = useState(0);
  const [playing, setPlaying] = useState<boolean | null>(null);
  const activeVideo = useRef<HTMLVideoElement>(null);
  const hasVideo = slides.some(({ kind }) => kind === "video");
  const activeKind = slides[active]?.kind;

  useEffect(() => {
    const preference = window.matchMedia("(prefers-reduced-motion: reduce)");
    function syncPreference() {
      setPlaying(!preference.matches);
    }
    syncPreference();
    preference.addEventListener("change", syncPreference);
    return () => preference.removeEventListener("change", syncPreference);
  }, []);

  useEffect(() => {
    const video = activeVideo.current;
    if (video) video.currentTime = 0;
  }, [active]);

  useEffect(() => {
    const video = activeVideo.current;
    if (!video || !playing) return;
    video.muted = true;
    void video.play().catch(() => {});
    return () => video.pause();
  }, [active, playing]);

  useEffect(() => {
    if (!playing || count < 2 || activeKind !== "image") return;
    const timer = window.setTimeout(() => {
      setActive((current) => (current + 1) % count);
    }, 5000);
    return () => window.clearTimeout(timer);
  }, [active, activeKind, count, playing]);

  return <>
    <div className="hero-media">
      {slides.map(({ id, src, kind }, index) => kind === "video" ? (
        <video
          key={id}
          ref={index === active ? activeVideo : undefined}
          className={index === active ? "is-active" : undefined}
          aria-hidden="true"
          src={src}
          muted
          loop={count === 1}
          onEnded={() => {
            if (playing && count > 1) {
              setActive((current) => current === index ? (current + 1) % count : current);
            }
          }}
          playsInline
          preload="metadata"
        />
      ) : (
        <Image
          key={id}
          className={index === active ? "is-active" : undefined}
          aria-hidden={index !== active}
          src={src}
          alt=""
          fill
          unoptimized
          loading="eager"
          fetchPriority={index === 0 ? "high" : "low"}
        />
      ))}
    </div>
    {(count > 1 || hasVideo) && <div className="hero-controls" aria-label="Hero banners" role="group">
      {count > 1 && slides.map(({ id }, index) => (
        <button
          key={id}
          type="button"
          className="hero-slide"
          aria-label={`Show banner ${index + 1}`}
          aria-pressed={index === active}
          onClick={() => setActive(index)}
        />
      ))}
      {playing !== null && <button type="button" className="motion-control" onClick={() => setPlaying(!playing)}>
        {playing ? "Pause" : "Play"}
      </button>}
    </div>}
  </>;
}
