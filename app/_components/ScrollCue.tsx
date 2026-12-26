"use client";

import type { MouseEvent } from "react";
import Arrow from "./Arrow";

// Down arrow that glides to a section on the same page (a plain anchor link without JavaScript).
export default function ScrollCue({ target, label, className }: { target: string; label: string; className?: string }) {
  const scroll = (event: MouseEvent<HTMLAnchorElement>) => {
    const section = document.getElementById(target);
    if (!section || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    section.focus({ preventScroll: true });
    section.scrollIntoView({ behavior: reduced ? "auto" : "smooth" });
  };
  return <a className={className} href={`#${target}`} aria-label={label} onClick={scroll}><Arrow direction="down" /></a>;
}
