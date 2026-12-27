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

  // Custom cursor: a small white ball trailing soft, widening smoke along the path it took.
  // Holding the mouse button brings out a few blurred crescents around it; they fade on release.
  useEffect(() => {
    const canvas = cursor.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;
    const media = window.matchMedia("(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)");
    const root = document.documentElement;
    const RADIUS = 6; // the ball, in px
    const LIFE = 520; // how long the smoke lasts, in ms
    const STEP = 2; // px between puffs of smoke
    const LIMIT = 260; // most puffs at once, which caps the trail at about 520px
    type Point = { x: number; y: number };
    const head = { x: 0, y: 0 };
    let corner: Point = { x: 0, y: 0 }; // previous pointer position
    let joint: Point = { x: 0, y: 0 }; // where the stored smoke ends
    let puffs: (Point & { born: number })[] = [];
    let crescents: (Point & { angle: number; length: number; bend: number; spin: number; glow: number })[] = [];
    const state = { size: 1, targetSize: 1, alpha: 0, targetAlpha: 1, bloom: 0, over: false, pressed: false };
    let clock = 0;
    let frame = 0;
    let last = 0;

    // One soft white puff, drawn once and stamped many times.
    const puff = document.createElement("canvas");
    puff.width = puff.height = 64;
    const brush = puff.getContext("2d");
    if (brush) {
      const soft = brush.createRadialGradient(32, 32, 0, 32, 32, 32);
      soft.addColorStop(0, "rgba(255,255,255,1)");
      soft.addColorStop(0.35, "rgba(255,255,255,0.75)");
      soft.addColorStop(0.7, "rgba(255,255,255,0.2)");
      soft.addColorStop(1, "rgba(255,255,255,0)");
      brush.fillStyle = soft;
      brush.fillRect(0, 0, 64, 64);
    }

    // Evenly spaced points on the curve from one point to another, pulled towards a control point.
    const curve = (from: Point, control: Point, to: Point) => {
      const length = Math.hypot(control.x - from.x, control.y - from.y) + Math.hypot(to.x - control.x, to.y - control.y);
      const count = Math.min(LIMIT, Math.floor(length / STEP));
      return Array.from({ length: count }, (_, index) => {
        const t = (index + 1) / count;
        const a = (1 - t) * (1 - t);
        const b = 2 * t * (1 - t);
        return { x: a * from.x + b * control.x + t * t * to.x, y: a * from.y + b * control.y + t * t * to.y };
      });
    };
    const draw = () => {
      ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);
      const radius = RADIUS * state.size;

      // Smoke: as wide as the ball at first, then spreading and thinning out.
      const stamp = (point: Point, age: number) => {
        const left = 1 - age;
        const spread = radius * (1.55 + age * 1.6);
        ctx.globalAlpha = state.alpha * 0.3 * left * left;
        ctx.drawImage(puff, point.x - spread, point.y - spread, spread * 2, spread * 2);
      };
      puffs.forEach((point) => stamp(point, Math.min(1, (clock - point.born) / LIFE)));
      if (puffs.length) curve(joint, corner, head).forEach((point) => stamp(point, 0));

      // Crescents while the button is held.
      if (state.bloom > 0.01) {
        ctx.fillStyle = "#fff";
        // Only the shadow is visible (the shape itself is drawn off screen), which gives a true soft blur in every browser.
        const away = 10000;
        const ratio = canvas.width / window.innerWidth;
        ctx.shadowColor = "#fff";
        ctx.shadowBlur = 5 * ratio;
        ctx.shadowOffsetX = away * ratio;
        crescents.forEach(({ x, y, angle, length, bend, spin, glow }) => {
          ctx.save();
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
        ctx.shadowOffsetX = 0;
      }

      // The ball. A soft dark edge underneath keeps it visible on light artwork; on black it disappears.
      ctx.globalAlpha = state.alpha;
      ctx.fillStyle = "#fff";
      ctx.shadowColor = "rgba(0,0,0,0.75)";
      ctx.shadowBlur = 7;
      ctx.beginPath();
      ctx.arc(head.x, head.y, radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.shadowColor = "transparent";
      ctx.shadowBlur = 0;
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
      puffs = puffs.filter((point) => clock - point.born < LIFE);
      // Once the pointer rests, the last stretch of smoke joins the ball.
      if (!puffs.length) joint = corner = { ...head };
      draw();
      const settled = !puffs.length && [state.targetSize - state.size, state.targetAlpha - state.alpha, bloom - state.bloom].every((gap) => Math.abs(gap) < 0.005);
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
      // Store the smoke up to halfway between the last two positions, which keeps fast curves round.
      const middle = { x: (corner.x + point.x) / 2, y: (corner.y + point.y) / 2 };
      puffs.push(...curve(joint, corner, middle).map((puffed) => ({ ...puffed, born: clock })));
      if (puffs.length > LIMIT) puffs = puffs.slice(-LIMIT);
      joint = middle;
      corner = point;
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
          glow: 0.4 + Math.random() * 0.4,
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
