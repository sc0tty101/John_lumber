import type { ReactNode } from "react";

export function PixelPanel({
  children,
  className = "",
  tone = "cream",
}: {
  children: ReactNode;
  className?: string;
  tone?: "cream" | "forest";
}) {
  const toneClass =
    tone === "forest"
      ? "bg-forest-700 text-cream-50"
      : "bg-panel text-ink";

  return (
    <div className={`pixel-border p-4 sm:p-5 ${toneClass} ${className}`}>
      {children}
    </div>
  );
}
