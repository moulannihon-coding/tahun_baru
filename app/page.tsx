"use client";
import dynamic from "next/dynamic";

// Canvas, audio, dan WebSocket hanya ada di browser
const App = dynamic(() => import("../src/App"), { ssr: false });

export default function Page() {
  return <App />;
}
