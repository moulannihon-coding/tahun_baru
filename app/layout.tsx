import "../src/index.css";
import "../src/extra.css";
import "../src/font.css";
import type { ReactNode } from "react";

export const metadata = { title: "Tahun Baru 2027" };
export const viewport = { width: "device-width", initialScale: 1, themeColor: "#030611" };

export default function Layout({ children }: { children: ReactNode }) {
  return (
    <html lang="id">
      <head>
        <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Dancing+Script:wght@700&family=Orbitron:wght@600;900&display=swap" />
      </head>
      <body>{children}</body>
    </html>
  );
}
