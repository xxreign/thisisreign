import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import type { CSSProperties } from "react";
import { anton } from "../../_lib/fonts";
import { Row, Whole, type Shot } from "../ProjectMedia";
import styles from "../project.module.css";

export const metadata: Metadata = {
  title: "In the Dark | XXREIGN",
  description: "In the Dark: a lighting feature that could apply to runway spatial design, scripted in Grasshopper.",
};

const dir = "/work/in-the-dark";
const img = (file: string, width: number, height: number, alt: string, caption?: string): Shot => ({ src: `${dir}/${file}`, width, height, alt, caption });

const meta = [
  { label: "DISCIPLINE", value: "Creative Direction, 3D Spatial Design, Lighting Design" },
  { label: "YEAR", value: "2024, Redesigned in 2026" },
];

const hero = img("p1.jpg", 1672, 940, "The In the Dark lighting feature glowing in a dark space");
const ceiling = img("p5.jpg", 2400, 1505, "The lighting feature seen from below as a ceiling", "Lighting feature, ceiling view");
const renders = [
  img("p3.jpg", 1672, 940, "Render of the design as a lighting feature, view 1"),
  img("p4.jpg", 1672, 940, "Render of the design as a lighting feature, view 2"),
];
const runway = img("p6.jpg", 1672, 940, "The same design turned upside down into a runway", "The same design turned upside down into a runway");
const runwayLit = img("p7.jpg", 1672, 940, "The runway with lighting added", "Runway with lighting added");

const Q = 90;
const VIDEO = { width: 1024, height: 682 };

function SectionHeader({ id, title }: { id: string; title: string }) {
  return (
    <div className={styles.sectionHeader} data-reveal="" suppressHydrationWarning>
      <h2 id={`${id}-heading`} className={anton.className}>{title}</h2>
    </div>
  );
}

// A single full-width image, with its caption if it has one.
function Single({ shot }: { shot: Shot }) {
  return (
    <figure className={styles.rowItem} data-reveal="" suppressHydrationWarning>
      <Whole src={shot.src} width={shot.width} height={shot.height} alt={shot.alt} sizes="100vw" quality={Q} />
      {shot.caption && <figcaption className={styles.caption}>{shot.caption}</figcaption>}
    </figure>
  );
}

export default function InTheDarkPage() {
  return (
    <main className={styles.page}>
      {/* Hero: the lighting feature, full width under the nav. */}
      <header className={styles.videoHero}>
        <Image src={hero.src} width={hero.width} height={hero.height} alt={hero.alt} sizes="100vw" quality={Q} priority className={styles.whole} />
      </header>

      <div id="overview" className={styles.content}>
        <div className={`${styles.sectionHeader} ${styles.titleRow}`} data-reveal="" suppressHydrationWarning>
          <h1 className={anton.className}>IN THE DARK</h1>
        </div>

        <dl className={styles.meta} data-reveal="" suppressHydrationWarning>
          {meta.map(({ label, value }) => (
            <div key={label}>
              <dt className={styles.label}>{label}</dt>
              <dd>{value}</dd>
            </div>
          ))}
        </dl>

        <section className={styles.section} aria-labelledby="about-heading">
          <SectionHeader id="about" title="ABOUT THE PROJECT" />
          <div className={`${styles.copy} ${styles.copySmall}`} data-reveal="" suppressHydrationWarning>
            <p>A lighting feature that could apply to runway spatial design. Script geometry in Grasshopper.</p>
          </div>
        </section>

        <section className={styles.section} aria-label="Animation and renders">
          <div className={styles.stack}>
            {/* The animation and the ceiling view side by side at equal height (flex-grow = width/height). */}
            <div className={`${styles.row} ${styles.stackOnPhone}`} data-reveal="" suppressHydrationWarning>
              <figure className={styles.rowItem} style={{ "--ratio": VIDEO.width / VIDEO.height } as CSSProperties}>
                <video
                  className={styles.whole}
                  src={`${dir}/animation.mp4`}
                  poster={`${dir}/animation-poster.jpg`}
                  width={VIDEO.width}
                  height={VIDEO.height}
                  autoPlay
                  muted
                  loop
                  playsInline
                  aria-label="Animation of the lighting feature changing shape"
                />
                <figcaption className={styles.caption}>Animation showing the variety and flexibility of the design.</figcaption>
              </figure>
              <figure className={styles.rowItem} style={{ "--ratio": ceiling.width / ceiling.height } as CSSProperties}>
                <Whole src={ceiling.src} width={ceiling.width} height={ceiling.height} alt={ceiling.alt} sizes="(max-width: 760px) 100vw, 50vw" quality={Q} />
                <figcaption className={styles.caption}>{ceiling.caption}</figcaption>
              </figure>
            </div>

            <figure className={styles.figureBlock} data-reveal="" suppressHydrationWarning>
              <Row shots={renders} sizes="(max-width: 760px) 100vw, 50vw" quality={Q} className={styles.stackOnPhone} />
              <figcaption className={styles.caption}>Renders of the design as a lighting feature.</figcaption>
            </figure>

            <Single shot={runway} />
            <Single shot={runwayLit} />
            <Single shot={{ ...hero, alt: "The In the Dark lighting feature, closing view" }} />
          </div>
        </section>

        <nav className={styles.pager} aria-label="Project navigation">
          <Link href="/work">← WORK</Link>
          <Link href="/work/soft-and-hard">NEXT PROJECT →</Link>
        </nav>
      </div>

      <footer className={styles.footer}>© REIGN ZHOU 2026</footer>
    </main>
  );
}
