"use client";

import { useEffect, useRef } from "react";

interface RoughTitleProps {
  text: string;
  highlight: string;
  className?: string;
}

/**
 * Renders the hero heading and draws a rough-notation highlight (yellow)
 * over `highlight`. rough-notation is dynamically imported because it uses
 * browser APIs; the effect runs once on the client.
 */
export default function RoughTitle({ text, highlight, className = "" }: RoughTitleProps) {
  const markRef = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    let cancelled = false;
    let annotation: { show: () => void; remove: () => void } | null = null;

    (async () => {
      if (!markRef.current) return;
      const { annotate } = await import("rough-notation");
      if (cancelled || !markRef.current) return;
      annotation = annotate(markRef.current, {
        type: "highlight",
        color: "#FDE047",
        strokeWidth: 3,
        iterations: 2,
        padding: 6,
      });
      annotation.show();
    })();

    return () => {
      cancelled = true;
      annotation?.remove();
    };
  }, []);

  const idx = text.indexOf(highlight);
  const before = idx >= 0 ? text.slice(0, idx) : text;
  const after = idx >= 0 ? text.slice(idx + highlight.length) : "";

  return (
    <h1 className={className}>
      {before}
      <span ref={markRef} className="whitespace-nowrap">
        {highlight}
      </span>
      {after}
    </h1>
  );
}
