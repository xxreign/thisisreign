"use client";

import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";
import styles from "./MotionLayer.module.css";

// Site-wide motion: scroll reveals, a scroll progress line, pointer parallax and a custom cursor.
// Everything is skipped when the visitor prefers reduced motion.
export default function MotionLayer() {
  const pathname = usePathname();
  const cursor = useRef<HTMLCanvasElement>(null);
  const progress = useRef<HTMLDivElement>(null);

  // Scroll reveals: re-scan on every route change.
  useEffect(() => {
    const root = document.documentElement;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const targets = Array.from(document.querySelectorAll<HTMLElement>("[data-reveal]"));
    if (reduced || !("IntersectionObserver" in window)) {
      targets.forEach((el) => el.setAttribute("data-shown", ""));
      return;
    }
    root.classList.add("motion-ready");
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          entry.target.setAttribute("data-shown", "");
          observer.unobserve(entry.target);
        }
      },
      { rootMargin: "0px 0px -8% 0px", threshold: 0.12 },
    );
    targets.forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, [pathname]);

  // Scroll progress line + pointer parallax variables.
  useEffect(() => {
    const root = document.documentElement;
    const bar = progress.current;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
    let frame = 0;
    const update = () => {
      frame = 0;
      const max = root.scrollHeight - window.innerHeight;
      const ratio = max > 40 ? Math.min(1, Math.max(0, window.scrollY / max)) : 0;
      if (bar) bar.style.transform = `scaleX(${ratio})`;
    };
    const schedule = () => { if (!frame) frame = requestAnimationFrame(update); };
    const parallax = (event: PointerEvent) => {
      if (reduced.matches || event.pointerType !== "mouse") return;
      root.style.setProperty("--px", ((event.clientX / window.innerWidth) * 2 - 1).toFixed(3));
      root.style.setProperty("--py", ((event.clientY / window.innerHeight) * 2 - 1).toFixed(3));
    };
    update();
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    window.addEventListener("pointermove", parallax, { passive: true });
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
      window.removeEventListener("pointermove", parallax);
    };
  }, [pathname]);

  // Custom cursor: a small white meteor. The head sits exactly on the pointer; the tail follows the path it took,
  // stretching with speed and drawing back to a short streak at rest. It brightens slightly over links.
  useEffect(() => {
    const canvas = cursor.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;
    const media = window.matchMedia("(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)");
    const root = document.documentElement;
    const COUNT = 18; // points along the tail
    const REST = 1.9; // px between points at rest (about 32px of tail)
    const MAX = 9; // px between points at full speed (about 150px of tail)
    const tail = Array.from({ length: COUNT }, () => ({ x: 0, y: 0 }));
    const state = { size: 1, targetSize: 1, alpha: 0, targetAlpha: 1, over: false, pressed: false };
    let frame = 0;
    let last = 0;

    const resize = () => {
      const ratio = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(window.innerWidth * ratio);
      canvas.height = Math.round(window.innerHeight * ratio);
      ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
      draw();
    };
    const draw = () => {
      ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);
      if (state.alpha < 0.01) return;
      const head = tail[0];
      const radius = 2.5 * state.size;
      const reach = Math.max(1, ...tail.map((point) => Math.hypot(point.x - head.x, point.y - head.y)));

      // The tail's outline: as wide as the head at one end, narrowing to a point at the other.
      const left: [number, number][] = [];
      const right: [number, number][] = [];
      tail.forEach((point, index) => {
        const before = tail[Math.max(0, index - 1)];
        const after = tail[Math.min(COUNT - 1, index + 1)];
        const length = Math.hypot(after.x - before.x, after.y - before.y) || 1;
        const half = radius * 0.95 * (1 - index / (COUNT - 1)) ** 1.3;
        const nx = (-(after.y - before.y) / length) * half;
        const ny = ((after.x - before.x) / length) * half;
        left.push([point.x + nx, point.y + ny]);
        right.unshift([point.x - nx, point.y - ny]);
      });
      const streak = new Path2D();
      [...left, ...right].forEach(([x, y], index) => (index ? streak.lineTo(x, y) : streak.moveTo(x, y)));
      streak.closePath();
      const ball = new Path2D();
      ball.arc(head.x, head.y, radius, 0, Math.PI * 2);
      // Fades from the head outwards to the end of the tail.
      const fade = (radiusOut: number, stops: [number, string][]) => {
        const gradient = ctx.createRadialGradient(head.x, head.y, 0, head.x, head.y, radiusOut);
        stops.forEach(([at, color]) => gradient.addColorStop(at, color));
        return gradient;
      };
      ctx.globalAlpha = state.alpha;

      // Underneath, a thin dark edge keeps the white shape visible on light artwork; on black it disappears.
      ctx.shadowColor = "rgba(0,0,0,0.9)";
      ctx.shadowBlur = 6;
      ctx.lineWidth = 2;
      ctx.strokeStyle = fade(reach, [[0, "rgba(0,0,0,0.7)"], [1, "rgba(0,0,0,0)"]]);
      ctx.stroke(streak);
      ctx.stroke(ball);
      ctx.shadowColor = "transparent";
      ctx.shadowBlur = 0;

      // Then the light: a soft halo, the tail and the head.
      ctx.fillStyle = fade(radius * 4.5, [[0, "rgba(255,255,255,0.42)"], [0.4, "rgba(255,255,255,0.12)"], [1, "rgba(255,255,255,0)"]]);
      ctx.beginPath();
      ctx.arc(head.x, head.y, radius * 4.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = fade(reach, [[0, "rgba(255,255,255,0.95)"], [0.45, "rgba(255,255,255,0.5)"], [1, "rgba(255,255,255,0)"]]);
      ctx.fill(streak);
      ctx.fillStyle = "#fff";
      ctx.fill(ball);
    };
    const tick = (time: number) => {
      const delta = last ? Math.min(time - last, 40) : 16.67;
      last = time;
      const follow = 1 - Math.exp(-delta / 14);
      const ease = 1 - Math.exp(-delta / 90);
      let moved = 0;
      for (let index = 1; index < COUNT; index += 1) {
        const lead = tail[index - 1];
        const point = tail[index];
        const { x, y } = point;
        point.x += (lead.x - point.x) * follow;
        point.y += (lead.y - point.y) * follow;
        // Keep neighbours between REST and MAX apart, so the streak keeps its direction and never gets too long.
        let dx = point.x - lead.x;
        let dy = point.y - lead.y;
        let gap = Math.hypot(dx, dy);
        if (gap < 0.001) { dx = 1; dy = 1; gap = Math.SQRT2; }
        const spacing = Math.min(MAX, Math.max(REST, gap));
        point.x = lead.x + (dx / gap) * spacing;
        point.y = lead.y + (dy / gap) * spacing;
        moved = Math.max(moved, Math.abs(point.x - x), Math.abs(point.y - y));
      }
      state.size += (state.targetSize - state.size) * ease;
      state.alpha += (state.targetAlpha - state.alpha) * ease;
      draw();
      const settled = moved < 0.02 && Math.abs(state.targetSize - state.size) < 0.005 && Math.abs(state.targetAlpha - state.alpha) < 0.005;
      frame = settled ? 0 : requestAnimationFrame(tick);
      if (settled) last = 0;
    };
    const wake = () => {
      state.targetSize = (state.over ? 1.6 : 1) * (state.pressed ? 0.7 : 1);
      if (!frame) frame = requestAnimationFrame(tick);
    };
    const move = (event: PointerEvent) => {
      if (!media.matches || event.pointerType !== "mouse") return;
      if (!root.classList.contains("has-cursor")) {
        root.classList.add("has-cursor");
        // Start with a short streak to the lower right, like a normal arrow cursor.
        tail.forEach((point, index) => {
          point.x = event.clientX + index * REST * Math.SQRT1_2;
          point.y = event.clientY + index * REST * Math.SQRT1_2;
        });
      }
      tail[0].x = event.clientX;
      tail[0].y = event.clientY;
      state.over = event.target instanceof Element && event.target.closest("a, button, [data-cursor]") !== null;
      state.targetAlpha = 1;
      wake();
    };
    const hide = () => { state.targetAlpha = 0; wake(); };
    const show = () => { state.targetAlpha = 1; wake(); };
    const down = () => { state.pressed = true; wake(); };
    const up = () => { state.pressed = false; wake(); };
    const off = () => { if (!media.matches) root.classList.remove("has-cursor"); };
    resize();
    window.addEventListener("resize", resize);
    window.addEventListener("pointermove", move, { passive: true });
    window.addEventListener("pointerdown", down);
    window.addEventListener("pointerup", up);
    root.addEventListener("pointerleave", hide);
    root.addEventListener("pointerenter", show);
    media.addEventListener("change", off);
    return () => {
      cancelAnimationFrame(frame);
      root.classList.remove("has-cursor");
      window.removeEventListener("resize", resize);
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerdown", down);
      window.removeEventListener("pointerup", up);
      root.removeEventListener("pointerleave", hide);
      root.removeEventListener("pointerenter", show);
      media.removeEventListener("change", off);
    };
  }, []);

  return (
    <>
      <div ref={progress} className={styles.progress} aria-hidden="true" />
      <canvas ref={cursor} className={styles.cursor} aria-hidden="true" />
    </>
  );
}
