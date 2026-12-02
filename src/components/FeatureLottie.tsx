"use client";

import { Lottie } from "lottie-react";

/**
 * Looping Lottie animation (slow speed 0.6, SVG renderer) for the
 * "Cara Order" section. `src` may be a public LottieFiles JSON URL; the
 * engine loads and renders it client-side.
 */
export default function FeatureLottie({ src, label }: { src: string; label: string }) {
  return (
    <div className="h-40 flex items-center justify-center">
      <Lottie
        src={src}
        loop
        autoplay
        speed={0.6}
        renderer="svg"
        className="h-40 w-full"
        aria-label={label}
      />
    </div>
  );
}
