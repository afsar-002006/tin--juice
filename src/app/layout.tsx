import type { Metadata, Viewport } from "next";
import "./globals.css";

const GOOGLE_FONTS_URL =
  "https://fonts.googleapis.com/css2?" +
  [
    "family=Anybody:wdth,wght@50..150,400..900",
    "family=Big+Shoulders+Display:wght@700;800;900",
    "family=Big+Shoulders:wght@700;800;900",
    "family=Fraunces:ital,wght@0,400..700;1,400..700",
    "family=Fredoka:wght@500;600;700",
    "family=Instrument+Serif:ital@0;1",
    "family=Inter+Tight:wght@400;500;600;700",
    "family=Sedgwick+Ave+Display",
  ].join("&") +
  "&display=swap";

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export const metadata: Metadata = {
  title: "Kilnhouse — Bengaluru Craft Brewery | Six Cans, One Story",
  description:
    "Scroll-driven 3D craft beer experience from Kilnhouse Brewery, Bengaluru. Six beers, one flying tin can, and a six-pack builder.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link rel="stylesheet" href={GOOGLE_FONTS_URL} />
      </head>
      <body>{children}</body>
    </html>
  );
}
