import { useEffect, useRef } from "react";
import "../latar.css";

// Bulan dan gedung digambar sekali saja, jadi ringan
export function Latar() {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const draw = () => {
      const cv = ref.current!, g = cv.getContext("2d")!;
      const w = (cv.width = innerWidth), h = (cv.height = innerHeight);
      let seed = 7;
      const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
      const disc = (x: number, y: number, r: number, inner: number, stops: string[], dx = 0) => {
        const f = g.createRadialGradient(x - dx, y - dx, inner, x, y, r);
        stops.forEach((c, i) => f.addColorStop(i / (stops.length - 1), c));
        g.fillStyle = f; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill();
      };
      const mx = w * 0.8, my = h * 0.23, R = 38;
      disc(mx, my, R * 2.6, R, ["#ffe9a866", "#ffe9a800"]);
      disc(mx, my, R, 2, ["#fffdf0", "#f4dfa0", "#a98b5c"], 13);
      for (let i = 0; i < 22; i++) {
        const a = rnd() * 7, d = Math.sqrt(rnd()) * R * 0.78, r = 1.5 + rnd() * rnd() * 9;
        const x = mx + Math.cos(a) * d, y = my + Math.sin(a) * d;
        disc(x, y, r, 0, ["#8a6f4a99", "#a9895a66", "#fff6d055"], -r * 0.3);
      }
      const base = h * 0.94;
      const layers = [
        { tall: 0.34, face: "#2b1a66", side: "#1a0f45", lit: 0.2 },
        { tall: 0.27, face: "#171048", side: "#0c082c", lit: 0.3 },
        { tall: 0.16, face: "#0b0825", side: "#05030f", lit: 0.35 }
      ];
      // menara ikonik: digambar di antara lapisan gedung
      const towers = () => {
        const glowLine = (c: string, x: number, y: number, bw: number, bh: number) => { g.fillStyle = c; g.fillRect(x, y, bw, bh); };
        const tx = w * 0.22, top = base - h * 0.46;
        glowLine("#22e8ff", tx - 2, top, 4, h * 0.46);
        glowLine("#ff2e9a", tx - 11, top + h * 0.17, 4, h * 0.29);
        glowLine("#ff2e9a", tx + 7, top + h * 0.17, 4, h * 0.29);
        for (const [dy, r] of [[0.07, 11], [0.17, 20], [0.34, 26]]) disc(tx, top + h * dy, r, 1, ["#fff", "#ff4fb0", "#4a1070"], r * 0.35);
        for (const [px, tall, col] of [[0.7, 0.43, "#22e8ff"], [0.86, 0.37, "#ffc53d"]] as const) {
          const x = w * px, y = base - h * tall;
          g.fillStyle = "#1c1258"; g.beginPath(); g.moveTo(x - 22, base); g.lineTo(x - 9, y); g.lineTo(x + 9, y - 14); g.lineTo(x + 22, base); g.fill();
          g.strokeStyle = col; g.lineWidth = 2; g.stroke();
          for (let yy = y + 12; yy < base; yy += 12) glowLine(col + "99", x - 6, yy, 12, 2);
        }
      };
      for (const L of layers) {
        if (L === layers[1]) towers();
        for (let x = -10; x < w; ) {
          const bw = 30 + rnd() * 34, bh = h * L.tall * (0.45 + rnd() * 0.55), y = base - bh, d = 9;
          g.fillStyle = L.face; g.fillRect(x, y, bw, bh);
          g.fillStyle = L.side; g.beginPath();
          g.moveTo(x + bw, y); g.lineTo(x + bw + d, y - d); g.lineTo(x + bw + d, base); g.lineTo(x + bw, base); g.fill();
          g.fillStyle = "#5b46b8"; g.beginPath();
          g.moveTo(x, y); g.lineTo(x + d, y - d); g.lineTo(x + bw + d, y - d); g.lineTo(x + bw, y); g.fill();
          const neon = ["#22e8ff", "#ff2e9a", "#ffc53d"][Math.floor(rnd() * 3)];
          g.fillStyle = neon; g.fillRect(x, y, bw, 2);
          if (rnd() > 0.6) { g.fillRect(x + bw / 2, y - 24, 2, 16); g.fillRect(x + bw / 2 - 2, y - 28, 6, 4); }
          if (rnd() > 0.7) g.fillRect(x + 3, y, 2, bh);
          for (let wy = y + 8; wy < base - 6; wy += 9)
            for (let wx = x + 7; wx < x + bw - 6; wx += 8)
              if (rnd() < L.lit) { g.fillStyle = rnd() > 0.25 ? "#ffd77a" : "#8ff5ff"; g.fillRect(wx, wy, 3, 4); }
          x += bw + d + rnd() * 6;
        }
      }
      g.fillStyle = "#08051c"; g.fillRect(0, base, w, h - base);
      for (let i = 0; i < 130; i++) {
        g.fillStyle = ["#22e8ff66", "#ff2e9a66", "#ffc53d77"][i % 3];
        g.fillRect(rnd() * w, base + 3 + rnd() * (h - base), 6 + rnd() * 22, 1.5);
      }
    };
    draw();
    addEventListener("resize", draw);
    return () => removeEventListener("resize", draw);
  }, []);
  return <canvas ref={ref} className="latar" aria-hidden="true" />;
}
