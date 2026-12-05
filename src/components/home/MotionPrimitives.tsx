"use client";

import {
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type HTMLAttributes,
  type PointerEvent as ReactPointerEvent,
  type ReactNode,
} from "react";

export interface TechnicalBackdropProps {
  className?: string;
}

/**
 * Subtle technical grid + dot matrix + masked radial illumination
 * using JAS Connect surf blue (#1F3B8F) and ethereal green (#D8ECD6).
 */
export function TechnicalBackdrop({ className = "" }: TechnicalBackdropProps) {
  return (
    <div
      aria-hidden="true"
      className={`pointer-events-none absolute inset-0 overflow-hidden select-none ${className}`}
    >
      {/* Masked radial color washes */}
      <div
        className="absolute inset-0"
        style={{
          background:
            "radial-gradient(62% 55% at 18% 12%, rgba(31, 59, 143, 0.08) 0%, transparent 70%), radial-gradient(55% 50% at 84% 20%, rgba(216, 236, 214, 0.55) 0%, transparent 72%)",
        }}
      />

      {/* Subtle architectural grid */}
      <div
        className="absolute inset-0"
        style={{
          backgroundImage:
            "linear-gradient(to right, rgba(31, 59, 143, 0.045) 1px, transparent 1px), linear-gradient(to bottom, rgba(31, 59, 143, 0.045) 1px, transparent 1px)",
          backgroundSize: "40px 40px",
          maskImage: "radial-gradient(ellipse 85% 75% at 50% 35%, #000 35%, transparent 100%)",
          WebkitMaskImage:
            "radial-gradient(ellipse 85% 75% at 50% 35%, #000 35%, transparent 100%)",
        }}
      />

      {/* Fine dot matrix */}
      <div
        className="absolute inset-0"
        style={{
          backgroundImage: "radial-gradient(rgba(31, 59, 143, 0.12) 1px, transparent 1px)",
          backgroundSize: "20px 20px",
          maskImage: "radial-gradient(ellipse 70% 60% at 72% 45%, #000 10%, transparent 85%)",
          WebkitMaskImage: "radial-gradient(ellipse 70% 60% at 72% 45%, #000 10%, transparent 85%)",
        }}
      />
    </div>
  );
}

export interface SpotlightSurfaceProps extends HTMLAttributes<HTMLDivElement> {
  children: ReactNode;
  tone?: "blue" | "green";
}

/**
 * Pointer-following spotlight using CSS custom properties (--spot-x, --spot-y)
 * updated via requestAnimationFrame without triggering React state updates.
 * Automatically disabled for coarse pointers and prefers-reduced-motion.
 */
export function SpotlightSurface({
  children,
  tone = "blue",
  className = "",
  style,
  ...props
}: SpotlightSurfaceProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const rafRef = useRef<number | null>(null);
  const enabledRef = useRef<boolean>(false);

  useEffect(() => {
    if (typeof window === "undefined") {
      return;
    }
    const finePointer = window.matchMedia("(pointer: fine)").matches;
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    enabledRef.current = finePointer && !reducedMotion;

    return () => {
      if (rafRef.current !== null) {
        cancelAnimationFrame(rafRef.current);
      }
    };
  }, []);

  const handlePointerMove = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (!enabledRef.current || !containerRef.current) {
      return;
    }

    const clientX = event.clientX;
    const clientY = event.clientY;

    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
    }

    rafRef.current = requestAnimationFrame(() => {
      const el = containerRef.current;
      if (!el) {
        return;
      }
      const rect = el.getBoundingClientRect();
      const x = clientX - rect.left;
      const y = clientY - rect.top;
      el.style.setProperty("--spot-x", `${x}px`);
      el.style.setProperty("--spot-y", `${y}px`);
      el.style.setProperty("--spot-opacity", "1");
    });
  };

  const handlePointerLeave = () => {
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    const el = containerRef.current;
    if (el) {
      el.style.setProperty("--spot-opacity", "0");
    }
  };

  const spotlightColor = tone === "green" ? "rgba(216, 236, 214, 0.45)" : "rgba(31, 59, 143, 0.07)";

  const mergedStyle: CSSProperties = {
    ["--spot-x" as string]: "50%",
    ["--spot-y" as string]: "50%",
    ["--spot-opacity" as string]: "0",
    ...style,
  };

  return (
    <div
      ref={containerRef}
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      className={`relative overflow-hidden ${className}`}
      style={mergedStyle}
      {...props}
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 transition-opacity duration-300 ease-out"
        style={{
          opacity: "var(--spot-opacity, 0)",
          background: `radial-gradient(420px circle at var(--spot-x, 50%) var(--spot-y, 50%), ${spotlightColor}, transparent 70%)`,
        }}
      />
      <div className="relative z-10">{children}</div>
    </div>
  );
}

export interface HeroStaggerProps {
  children: ReactNode;
  delayMs?: number;
  className?: string;
}

/**
 * Coordinated hero entrance stagger (transform + opacity).
 * Content remains immediately accessible without a splash screen and honors
 * prefers-reduced-motion via CSS media rules.
 */
export function HeroStagger({ children, delayMs = 0, className = "" }: HeroStaggerProps) {
  return (
    <div
      className={`motion-safe:animate-[jasHeroEnter_520ms_cubic-bezier(0.2,0,0,1)_both] ${className}`}
      style={{ animationDelay: `${delayMs}ms` }}
    >
      {children}
      <style>{`
        @keyframes jasHeroEnter {
          from {
            opacity: 0;
            transform: translate3d(0, 12px, 0);
          }
          to {
            opacity: 1;
            transform: translate3d(0, 0, 0);
          }
        }
      `}</style>
    </div>
  );
}

export interface RevealSectionProps {
  children: ReactNode;
  className?: string;
  delayMs?: number;
  once?: boolean;
}

/**
 * Intersection Observer scroll reveal that runs once by default,
 * performs zero scroll-jacking, and cleans up observers on unmount.
 */
export function RevealSection({
  children,
  className = "",
  delayMs = 0,
  once = true,
}: RevealSectionProps) {
  const ref = useRef<HTMLDivElement | null>(null);
  const [isVisible, setIsVisible] = useState(true);
  const [hasMounted, setHasMounted] = useState(false);

  useEffect(() => {
    setHasMounted(true);

    if (typeof window === "undefined" || !("IntersectionObserver" in window)) {
      setIsVisible(true);
      return;
    }

    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reducedMotion) {
      setIsVisible(true);
      return;
    }

    const node = ref.current;
    if (!node) {
      return;
    }

    const rect = node.getBoundingClientRect();
    if (rect.top < window.innerHeight * 0.92) {
      setIsVisible(true);
      return;
    }

    setIsVisible(false);

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            setIsVisible(true);
            if (once) {
              observer.disconnect();
            }
          } else if (!once) {
            setIsVisible(false);
          }
        }
      },
      {
        threshold: 0.12,
        rootMargin: "0px 0px -40px 0px",
      }
    );

    observer.observe(node);

    return () => {
      observer.disconnect();
    };
  }, [once]);

  return (
    <div
      ref={ref}
      className={`transition-all duration-500 ease-[cubic-bezier(0.2,0,0,1)] ${
        !hasMounted || isVisible ? "opacity-100 translate-y-0" : "opacity-90 translate-y-2"
      } ${className}`}
      style={{ transitionDelay: isVisible ? `${delayMs}ms` : "0ms" }}
    >
      {children}
    </div>
  );
}
