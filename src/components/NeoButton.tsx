import Link from "next/link";
import type { ButtonHTMLAttributes, ReactNode } from "react";

type Variant = "primary" | "yellow" | "outline" | "green" | "red";

const variantClass: Record<Variant, string> = {
  primary: "neo-btn-primary",
  yellow: "neo-btn-yellow",
  outline: "neo-btn-outline",
  green: "neo-btn-green",
  red: "neo-btn-red",
};

interface BaseProps {
  variant?: Variant;
  className?: string;
  children: ReactNode;
}

type ButtonProps = BaseProps & ButtonHTMLAttributes<HTMLButtonElement> & { href?: undefined };
type LinkProps = BaseProps & { href: string };

export default function NeoButton(props: ButtonProps | LinkProps) {
  const { variant = "primary", className = "", children } = props;
  const cls = `neo-btn ${variantClass[variant]} ${className}`;

  if ("href" in props && props.href) {
    return (
      <Link href={props.href} className={cls}>
        {children}
      </Link>
    );
  }

  const { variant: _v, className: _c, children: _ch, ...rest } = props as ButtonProps;
  return (
    <button className={cls} {...rest}>
      {children}
    </button>
  );
}
