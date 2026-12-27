import Image from "next/image";
import Link from "next/link";
import type { CSSProperties } from "react";
import { anton } from "../_lib/fonts";
import { findProject, type SelectedWork } from "../_lib/selectedWorks";
import Arrow from "./Arrow";
import styles from "./SelectedWorks.module.css";

// Editorial project grid: full-bleed rows and asymmetric split rows, stacked on phones.
// The rows come from app/_lib/selectedWorks.ts.
export default function SelectedWorks({ id, rows }: { id: string; rows: SelectedWork[][] }) {
  return (
    <section id={id} className={styles.section} aria-labelledby={`${id}-heading`} tabIndex={-1}>
      <h2 id={`${id}-heading`} className={`${styles.heading} ${anton.className}`}>SELECTED WORKS</h2>
      <div className={styles.rows}>
        {rows.map((row) => {
          const widths = row.map((work) => work.width ?? 100);
          // The widest tile sets the row's height; its neighbours match it.
          const lead = Math.max(...widths) / widths.reduce((sum, width) => sum + width, 0);
          const split = row.length > 1;
          return (
            <div
              key={row.map((work) => work.slug).join("+")}
              className={styles.row}
              data-split={split ? "" : undefined}
              style={{ "--columns": widths.map((width) => `minmax(0, ${width}fr)`).join(" "), "--lead": lead } as CSSProperties}
            >
              {row.map((work, index) => {
                const project = findProject(work.slug);
                return (
                  <article key={work.slug} className={styles.item} data-reveal="" suppressHydrationWarning style={{ "--i": index } as CSSProperties}>
                    <Link className={styles.tile} href={project.url} data-cursor="view" data-shade={work.shade} data-tone={work.tone}>
                      <Image
                        className={styles.image}
                        src={work.cover ?? project.image}
                        alt=""
                        fill
                        quality={split ? 75 : 90}
                        sizes={split ? `(max-width: 760px) 100vw, (max-width: 1100px) ${Math.round(lead * 118)}vw, ${Math.round(lead * 100)}vw` : "(max-width: 760px) 190vw, 100vw"}
                        data-fit={work.fit}
                        style={project.objectPosition && !work.fit ? { objectPosition: project.objectPosition } : undefined}
                      />
                      <span className={styles.text}>
                        {/* Not shown on the image, but kept for screen readers and search engines. */}
                        <h3 className="sr-only">{project.title}</h3>
                        <span className={styles.discipline}>{project.label ?? project.category}</span>
                      </span>
                      <Arrow className={styles.arrow} />
                    </Link>
                  </article>
                );
              })}
            </div>
          );
        })}
      </div>
      <p className={styles.all} data-reveal="" suppressHydrationWarning>
        <Link className={`${styles.allLink} ${anton.className}`} href="/work">
          VIEW ALL WORK <Arrow className={styles.allArrow} />
        </Link>
      </p>
    </section>
  );
}
