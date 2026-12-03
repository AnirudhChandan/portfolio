"use client";

import Image from "next/image";
import { Fragment, useEffect, useRef, type ReactNode } from "react";

// The footer peacock's tail opens once, when you reach it: a Blender clip (blender/peacock.py) whose first frame is the
// SVG passed in as children, so it plays straight over it and stops on the open tail. Reduced motion gets the open still.
export default function PeacockClip({ children }: { children: ReactNode }) {
  const box = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const el = box.current!;
    const io = new IntersectionObserver(
      ([e]) => {
        if (!e.isIntersecting) return;
        io.disconnect();
        const video = [...el.querySelectorAll("video")].find((v) => v.offsetParent);
        video?.play().catch(() => {}); // e.g. iOS Low Power Mode: the bird just stays closed
      },
      { threshold: 0.6 },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  return (
    <div ref={box} aria-hidden="true" className="peacock-clip relative w-44 md:w-56">
      {children}
      {(["night", "morning"] as const).map((t) => (
        <Fragment key={t}>
          <video
            src={`/3d/peacock-${t}.mp4`}
            width={970}
            height={860}
            muted
            playsInline
            preload="none"
            onPlaying={(e) => (e.currentTarget.dataset.playing = "")}
            className={`${t}-only`}
          />
          <Image src={`/3d/peacock-${t}-open.webp`} alt="" width={970} height={860} sizes="(min-width: 768px) 14rem, 11rem" className={`${t}-only`} />
        </Fragment>
      ))}
    </div>
  );
}
