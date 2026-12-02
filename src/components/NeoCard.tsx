import type { ReactNode } from "react";

interface NeoCardProps {
  title?: ReactNode;
  children: ReactNode;
  className?: string;
  krem?: boolean;
}

export default function NeoCard({ title, children, className = "", krem = false }: NeoCardProps) {
  return (
    <div className={`${krem ? "neo-card-krem" : "neo-card"} p-6 ${className}`}>
      {title ? <h3 className="mb-4 text-lg leading-tight">{title}</h3> : null}
      {children}
    </div>
  );
}
