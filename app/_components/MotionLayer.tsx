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

  // Custom cursor: a small silver ball with a short comet tail of brushed, dissolving light behind it.
  // Holding the mouse button brings out a few blurred crescents around it; they fade on release.
  useEffect(() => {
    const canvas = cursor.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;
    const media = window.matchMedia("(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)");
    const root = document.documentElement;
    const RADIUS = 6.5; // the ball, in px
    const LIFE = 460; // how long the tail lingers once the ball rests, in ms
    const REACH = 96; // how far the tail stretches behind the ball, in px
    const STEP = 1.5; // px between the soft layers the tail is built from
    const LIMIT = Math.ceil(REACH / STEP);
    type Point = { x: number; y: number };
    type Layer = Point & { angle: number; born: number; phase: number };
    const head = { x: 0, y: 0 };
    let corner: Point = { x: 0, y: 0 }; // previous pointer position
    let joint: Point = { x: 0, y: 0 }; // where the stored tail ends
    let layers: Layer[] = [];
    let travelled = 0; // steps taken so far, which sets where the tail sways
    let crescents: (Point & { angle: number; length: number; bend: number; spin: number; glow: number; tone: string })[] = [];
    const state = { size: 1, targetSize: 1, alpha: 0, targetAlpha: 1, bloom: 0, over: false, pressed: false };
    let clock = 0;
    let moved = 0; // when the pointer last moved
    let frame = 0;
    let last = 0;

    const sprite = (size: number, paint: (brush: CanvasRenderingContext2D) => void) => {
      const image = document.createElement("canvas");
      image.width = image.height = size;
      const brush = image.getContext("2d");
      if (brush) paint(brush);
      return image;
    };
    const fill = (brush: CanvasRenderingContext2D, gradient: CanvasGradient, stops: [number, string][]) => {
      stops.forEach(([at, color]) => gradient.addColorStop(at, color));
      brush.fillStyle = gradient;
      brush.fillRect(0, 0, brush.canvas.width, brush.canvas.height);
    };

    // One layer of the tail: silver shaded across its width (bright on one side, dark on the other), soft all round.
    const sheen = sprite(64, (brush) => {
      fill(brush, brush.createLinearGradient(0, 8, 0, 56), [
        [0, "#d2d3d6"], [0.24, "#ffffff"], [0.5, "#ececee"], [0.7, "#96979c"], [0.86, "#5d5e63"], [1, "#77787d"],
      ]);
      brush.globalCompositeOperation = "destination-in";
      fill(brush, brush.createRadialGradient(32, 32, 0, 32, 32, 32), [
        [0, "rgba(0,0,0,1)"], [0.5, "rgba(0,0,0,0.85)"], [0.76, "rgba(0,0,0,0.3)"], [1, "rgba(0,0,0,0)"],
      ]);
    });

    // The ball: polished silver lit from the upper left, with light caught again along the lower edge.
    const ball = sprite(128, (brush) => {
      brush.beginPath();
      brush.arc(64, 64, 63, 0, Math.PI * 2);
      brush.clip();
      fill(brush, brush.createLinearGradient(34, 6, 94, 122), [
        [0, "#f4f4f6"], [0.3, "#e3e4e7"], [0.5, "#a6a7ac"], [0.64, "#5f6065"], [0.8, "#a9aaaf"], [1, "#f0f0f2"],
      ]);
      fill(brush, brush.createRadialGradient(44, 38, 0, 44, 38, 40), [
        [0, "rgba(255,255,255,1)"], [0.35, "rgba(255,255,255,0.85)"], [1, "rgba(255,255,255,0)"],
      ]);
    });

    // Evenly spaced layers on the curve from one point to another, pulled towards a control point.
    const curve = (from: Point, control: Point, to: Point): Layer[] => {
      const length = Math.hypot(control.x - from.x, control.y - from.y) + Math.hypot(to.x - control.x, to.y - control.y);
      const count = Math.floor(length / STEP);
      return Array.from({ length: count }, (_, index) => {
        const t = (index + 1) / count;
        const a = (1 - t) * (1 - t);
        const b = 2 * t * (1 - t);
        const dx = (1 - t) * (control.x - from.x) + t * (to.x - control.x);
        const dy = (1 - t) * (control.y - from.y) + t * (to.y - control.y);
        return {
          x: a * from.x + b * control.x + t * t * to.x,
          y: a * from.y + b * control.y + t * t * to.y,
          angle: Math.atan2(dy, dx),
          born: clock,
          phase: (travelled + index + 1) * STEP,
        };
      });
    };
    const draw = () => {
      ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);
      const radius = RADIUS * state.size;

      // A soft dark edge underneath keeps the ball visible on light artwork; on black it disappears.
      ctx.globalAlpha = state.alpha;
      ctx.fillStyle = "#55565a";
      ctx.shadowColor = "rgba(0,0,0,0.75)";
      ctx.shadowBlur = 7;
      ctx.beginPath();
      ctx.arc(head.x, head.y, radius - 0.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.shadowColor = "transparent";
      ctx.shadowBlur = 0;

      // The tail: as wide and nearly as solid as the ball where they meet, then widening, swaying and dissolving.
      const tail = [...layers, ...curve(joint, corner, head).map((layer) => ({ ...layer, born: moved }))].slice(-LIMIT);
      tail.forEach((layer, index) => {
        const age = Math.min(1, (clock - layer.born) / LIFE);
        const away = (tail.length - 1 - index) / LIMIT;
        const left = (1 - away) * (1 - age);
        const loose = 1 - left;
        const spread = radius * (1.4 + loose * 1.25);
        const sway = Math.sin(layer.phase / 34) * 5 * loose * loose;
        ctx.save();
        ctx.globalAlpha = state.alpha * 0.5 * left ** 2.8;
        ctx.translate(layer.x, layer.y);
        ctx.rotate(layer.angle);
        ctx.drawImage(sheen, -spread, sway - spread, spread * 2, spread * 2);
        ctx.restore();
      });

      // Crescents while the button is held.
      if (state.bloom > 0.01) {
        ctx.fillStyle = "#fff";
        // Only the shadow is visible (the shape itself is drawn off screen), which gives a true soft blur in every browser.
        const away = 10000;
        const ratio = canvas.width / window.innerWidth;
        ctx.shadowBlur = 5 * ratio;
        ctx.shadowOffsetX = away * ratio;
        crescents.forEach(({ x, y, angle, length, bend, spin, glow, tone }) => {
          ctx.save();
          ctx.shadowColor = tone;
          ctx.globalAlpha = state.alpha * state.bloom * glow;
          ctx.translate(x - away, y);
          ctx.rotate(angle + spin * state.bloom);
          ctx.scale(0.6 + 0.4 * state.bloom, 0.6 + 0.4 * state.bloom);
          ctx.beginPath();
          ctx.moveTo(-length / 2, 0);
          ctx.quadraticCurveTo(0, -bend, length / 2, 0);
          ctx.quadraticCurveTo(0, -bend * 0.45, -length / 2, 0);
          ctx.fill();
          ctx.restore();
        });
        ctx.shadowColor = "transparent";
        ctx.shadowBlur = ctx.shadowOffsetX = 0;
      }

      ctx.globalAlpha = state.alpha;
      ctx.drawImage(ball, head.x - radius, head.y - radius, radius * 2, radius * 2);
    };
    const resize = () => {
      const ratio = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(window.innerWidth * ratio);
      canvas.height = Math.round(window.innerHeight * ratio);
      ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
      draw();
    };
    const tick = (time: number) => {
      const delta = last ? Math.min(time - last, 40) : 16.67;
      last = time;
      clock += delta;
      const ease = 1 - Math.exp(-delta / 90);
      const bloom = state.pressed ? 1 : 0;
      state.size += (state.targetSize - state.size) * ease;
      state.alpha += (state.targetAlpha - state.alpha) * ease;
      state.bloom += (bloom - state.bloom) * (1 - Math.exp(-delta / 130));
      layers = layers.filter((layer) => clock - layer.born < LIFE);
      // Once the tail has faded, the next one starts from the ball.
      if (!layers.length && clock - moved >= LIFE) joint = corner = { ...head };
      draw();
      const settled = !layers.length && clock - moved >= LIFE && [state.targetSize - state.size, state.targetAlpha - state.alpha, bloom - state.bloom].every((gap) => Math.abs(gap) < 0.005);
      frame = settled ? 0 : requestAnimationFrame(tick);
      if (settled) last = 0;
    };
    const wake = () => {
      state.targetSize = (state.over ? 1.35 : 1) * (state.pressed ? 0.8 : 1);
      if (!frame) frame = requestAnimationFrame(tick);
    };
    const move = (event: PointerEvent) => {
      if (!media.matches || event.pointerType !== "mouse") return;
      const point = { x: event.clientX, y: event.clientY };
      if (!root.classList.contains("has-cursor")) {
        root.classList.add("has-cursor");
        corner = joint = point;
      }
      // Store the tail up to halfway between the last two positions, which keeps fast curves round.
      const middle = { x: (corner.x + point.x) / 2, y: (corner.y + point.y) / 2 };
      const added = curve(joint, corner, middle);
      if (added.length) {
        layers = [...layers, ...added].slice(-LIMIT);
        travelled += added.length;
        joint = middle;
      }
      corner = point;
      moved = clock;
      head.x = point.x;
      head.y = point.y;
      state.over = event.target instanceof Element && event.target.closest("a, button, [data-cursor]") !== null;
      state.targetAlpha = 1;
      wake();
    };
    const hide = () => { state.targetAlpha = 0; wake(); };
    const show = () => { state.targetAlpha = 1; wake(); };
    const down = (event: PointerEvent) => {
      if (!media.matches || event.pointerType !== "mouse") return;
      state.pressed = true;
      crescents = Array.from({ length: 7 }, (_, index) => {
        const around = ((index + Math.random() * 0.7) / 7) * Math.PI * 2;
        const distance = 30 + Math.random() * 50;
        return {
          x: event.clientX + Math.cos(around) * distance,
          y: event.clientY + Math.sin(around) * distance,
          angle: Math.random() * Math.PI * 2,
          length: 18 + Math.random() * 22,
          bend: 12 + Math.random() * 12,
          spin: (Math.random() - 0.5) * 1.2,
          glow: 0.45 + Math.random() * 0.4,
          tone: ["#ffffff", "#c4c5c8", "#8f9095"][index % 3],
        };
      });
      wake();
    };
    const up = () => { state.pressed = false; wake(); };
    const off = () => { if (!media.matches) root.classList.remove("has-cursor"); };
    resize();
    window.addEventListener("resize", resize);
    window.addEventListener("pointermove", move, { passive: true });
    window.addEventListener("pointerdown", down);
    window.addEventListener("pointerup", up);
    window.addEventListener("pointercancel", up);
    window.addEventListener("dragend", up);
    window.addEventListener("blur", up);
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
      window.removeEventListener("pointercancel", up);
      window.removeEventListener("dragend", up);
      window.removeEventListener("blur", up);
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
