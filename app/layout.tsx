import type { Metadata } from "next";
import "@fontsource/dm-sans/latin-400.css";
import "@fontsource/dm-sans/latin-600.css";
import "@fontsource/dm-sans/latin-500-italic.css";
import "@fontsource/dm-sans/latin-700.css";
import "@fontsource/barlow-condensed/latin-700.css";
import "@fontsource/barlow-condensed/latin-800.css";
import "@fontsource/instrument-serif/latin-400-italic.css";
import "@fontsource/archivo-black/latin-400.css";
import "@fontsource/special-elite/latin-400.css";
import "@fontsource/caveat/latin-700.css";
import "@fontsource/dm-serif-display/latin-400.css";
import "@fontsource/dm-serif-display/latin-400-italic.css";
import "@fontsource/caveat/latin-600.css";
import "./style.css";
import "./journal-ui.css";
import "./photo.css";
import { appURL, sitePath } from "../packages/core/app-address";
export const metadata: Metadata = {
  title: "My Bird Year Wrapped",
  metadataBase: new URL(appURL),
  alternates: { canonical: "./" },
  openGraph: {
    url: "./",
    title: "My Bird Year Wrapped",
    description: "Make your own birding recap from your eBird records.",
    type: "website",
    images: [
      {
        url: new URL("art/share-preview.png", appURL).href,
        width: 1200,
        height: 630,
        alt: "Illustrated Australian Raven on a My Bird Year Wrapped poster",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "My Bird Year Wrapped",
    images: [new URL("art/share-preview.png", appURL).href],
  },
  description:
    "Turn your birding records into a personal, shareable year in birds.",
};
export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body
        style={
          {
            "--botanical-gum": `url("${sitePath("/art/botanical/gum.webp")}")`,
            "--botanical-silver": `url("${sitePath("/art/botanical/silver.webp")}")`,
            "--botanical-paper": `url("${sitePath("/art/botanical/paper.webp")}")`,
          } as React.CSSProperties
        }
      >
        {children}
      </body>
    </html>
  );
}
