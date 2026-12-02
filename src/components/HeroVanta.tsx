"use client";

import { useEffect, useRef, type ReactNode } from "react";

/**
 * Hero background: Vanta.NET loaded from CDN (three.js + vanta.net UMD).
 * Mounts once on the client and destroys the instance on unmount.
 */
export default function HeroVanta({ children }: { children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let destroyed = false;
    let instance: { destroy: () => void } | null = null;

    const loadScript = (src: string): Promise<void> =>
      new Promise((resolve, reject) => {
        const existing = document.querySelector<HTMLScriptElement>(`script[src="${src}"]`);
        if (existing) {
          if (existing.dataset.loaded === "true") resolve();
          else {
            existing.addEventListener("load", () => resolve());
            existing.addEventListener("error", () => reject(new Error(`gagal memuat ${src}`)));
          }
          return;
        }
        const script = document.createElement("script");
        script.src = src;
        script.async = true;
        script.onload = () => {
          script.dataset.loaded = "true";
          resolve();
        };
        script.onerror = () => reject(new Error(`gagal memuat ${src}`));
        document.body.appendChild(script);
      });

    (async () => {
      try {
        await loadScript("https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.min.js");
        await loadScript("https://cdn.jsdelivr.net/npm/vanta@0.5.24/dist/vanta.net.min.js");
        if (destroyed || !ref.current) return;
        const VANTA = (window as unknown as { VANTA?: { NET: (opts: Record<string, unknown>) => { destroy: () => void } } }).VANTA;
        if (!VANTA) return;
        instance = VANTA.NET({
          el: ref.current,
          backgroundColor: 0xffffff,
          color: 0x1e3a8a,
          points: 0x7dd3fc,
          maxDistance: 22,
          spacing: 16,
          mouseControls: true,
          touchControls: true,
          gyroControls: false,
          speed: 0.55,
          scale: 1,
          scaleMobile: 0.8,
        });
      } catch (err) {
        console.warn("[HeroVanta] CDN tidak termuat, hero tampil tanpa animasi jaringan.", err);
      }
    })();

    return () => {
      destroyed = true;
      instance?.destroy();
    };
  }, []);

  return (
    <div ref={ref} className="relative min-h-[520px] w-full overflow-hidden">
      <div className="relative z-10 mx-auto max-w-6xl px-4 py-20 md:py-28">{children}</div>
    </div>
  );
}
