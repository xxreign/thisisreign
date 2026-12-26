// Thin line arrow, drawn rather than typed so phones never swap it for an emoji. Points up-right (↗) or down (↓).
export default function Arrow({ className, direction = "up-right" }: { className?: string; direction?: "up-right" | "down" }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" aria-hidden="true">
      <path d={direction === "down" ? "M12 2v19M4 13l8 8 8-8" : "M4 20 20 4M7 4h13v13"} />
    </svg>
  );
}
