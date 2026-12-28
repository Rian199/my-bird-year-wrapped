import { sitePath } from "../../packages/core/app-address";
import styles from "./guide.module.css";

export default function GuideLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <>
      <a href="#guide" className="skip">
        Skip to content
      </a>
      <header className="mast">
        <a className="brand" href={sitePath("/")}>
          My Bird Year Wrapped
        </a>
      </header>
      <main id="guide" tabIndex={-1} className={styles.guide}>
        {children}
      </main>
      <footer className={styles.footer}>
        <a href={sitePath("/")}>Open My Bird Year Wrapped</a>
        <a href={sitePath("/art/credits.txt")}>Artwork credits</a>
      </footer>
    </>
  );
}
