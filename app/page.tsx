import FrostGlassImage from "./_components/FrostGlassImage";
import ScrollCue from "./_components/ScrollCue";
import SelectedWorks from "./_components/SelectedWorks";
import { anton } from "./_lib/fonts";
import { selectedWorks } from "./_lib/selectedWorks";
import portrait from "../public/reign-portrait.jpg";
import styles from "./homepage.module.css";

export default function Home() {
  return (
    <main className={styles.homepage}>
      <div className={styles.composition}>
        <h1 className={`${styles.hero} ${anton.className}`} aria-label="THIS IS REIGN">
          <span className={`${styles.intro} drift`} style={{ "--d": "-14px" } as React.CSSProperties}>
            <span className="hero-word" style={{ "--i": 0 } as React.CSSProperties}>THIS</span>
            <span className="hero-word" style={{ "--i": 1 } as React.CSSProperties}>IS</span>
          </span>
          <span className={`${styles.name} drift`} style={{ "--d": "14px" } as React.CSSProperties}>
            <span className="hero-word" style={{ "--i": 2 } as React.CSSProperties}>REIGN</span>
          </span>
        </h1>
        <FrostGlassImage
          className={`${styles.portrait} drift`}
          src={portrait}
          alt="Reign seated in a mirrored elevator"
          sizes="(max-width: 760px) 64vw, 34vw"
          preload
        />
        <ScrollCue className={styles.cue} target="selected-works" label="Scroll to Selected Works" />
      </div>
      <SelectedWorks id="selected-works" rows={selectedWorks} />
      <footer className={styles.footer}>© REIGN ZHOU 2026</footer>
    </main>
  );
}
