import { useEffect, useRef, useState } from "react";

export function Naga() {
  const ref = useRef<HTMLCanvasElement>(null);
  const [aktif, setAktif] = useState(true);
  const target = useRef(1);
  target.current = aktif ? 1 : 0;
  useEffect(() => {
    const cv = ref.current!, g = cv.getContext("2d")!;
    const resize = () => { cv.width = innerWidth; cv.height = innerHeight; };
    resize();
    addEventListener("resize", resize);

    // garis neon: lapisan lebar tipis (cahaya) lalu inti terang
    const neon = (col: string, p: number[], fill?: string, wide = 2) => {
      g.beginPath(); g.moveTo(p[0], p[1]);
      for (let i = 2; i < p.length; i += 2) g.lineTo(p[i], p[i + 1]);
      if (fill) { g.closePath(); g.fillStyle = fill; g.fill(); }
      g.strokeStyle = col;
      g.globalAlpha = 0.25; g.lineWidth = wide * 4; g.stroke();
      g.globalAlpha = 1; g.lineWidth = wide; g.stroke();
    };
    const orb = (x: number, y: number, r: number, col: string) => {
      g.fillStyle = col;
      g.globalAlpha = 0.25; g.beginPath(); g.arc(x, y, r * 2.4, 0, 7); g.fill();
      g.globalAlpha = 1; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill();
    };
    const path = (t: number) => ({
      x: cv.width * (0.5 + 0.95 * Math.sin(t * 0.27)),
      y: cv.height * (0.34 + 0.17 * Math.sin(t * 0.61)) + Math.sin(t * 2.2) * 14
    });
    const body = Array.from({ length: 40 }, () => path(0));
    let frame = 0, last = 0, muncul = 0;

    const sky = (t: number) => {
      const w = cv.width, h = cv.height, cy = h * 0.1;
      for (let r = 0; r < 3; r++)
        for (let i = 0; i < 40; i++) {
          const a = (i / 40) * 6.283 + t * (r % 2 ? -0.12 : 0.12);
          const depth = (Math.sin(a) + 1) / 2;
          orb(w / 2 + Math.cos(a) * w * (0.44 - r * 0.07), cy + Math.sin(a) * (32 - r * 8), 1 + depth * 2, r === 1 ? "#35e0ff" : "#ffb13d");
        }
      // bintang jatuh: pelan, ekor panjang, sampai ke gedung
      // hanya dua bintang jatuh, masing-masing ada jeda
      for (let i = 0; i < 2; i++) {
        const fall = ((t / 11 + i / 2) % 1) / 0.6;
        if (fall > 1) continue;
        const x = w * (0.14 + ((i * 0.618) % 1) * 0.72), y = cy + fall * h * 0.62;
        const len = Math.min(170, fall * h * 0.62);
        const tail = g.createLinearGradient(x, y - len, x, y);
        tail.addColorStop(0, "transparent"); tail.addColorStop(1, i % 2 ? "#35e0ff" : "#ffd36a");
        g.globalAlpha = Math.min(1, (1 - fall) * 4);
        g.fillStyle = tail; g.fillRect(x - 1.5, y - len, 3, len);
        g.fillStyle = "#fff";
        g.beginPath(); g.arc(x, y, 3, 0, 7); g.fill();
        g.fillRect(x - 9, y - 0.5, 18, 1); g.fillRect(x - 0.5, y - 9, 1, 18);
      }
      g.globalAlpha = 1;
    };

    const draw = (now: number) => {
      frame = requestAnimationFrame(draw);
      if (now - last < 32) return;
      last = now;
      const t = now / 1000;
      g.clearRect(0, 0, cv.width, cv.height);
      g.lineJoin = g.lineCap = "round";
      sky(t);
      muncul += (target.current - muncul) * 0.045;
      if (muncul < 0.01) return;
      const n = t * 0.55; // naga lebih santai

      Object.assign(body[0], path(n));
      g.save();
      g.translate((1 - muncul) * cv.width * 1.8, 0); // menepi lalu hilang
      for (let i = 1; i < body.length; i++) {
        const p = body[i - 1], q = body[i];
        const a = Math.atan2(q.y - p.y, q.x - p.x) + Math.sin(n * 5 - i * 0.4) * 0.07;
        q.x = p.x + Math.cos(a) * 6; q.y = p.y + Math.sin(a) * 6;
      }
      // tepi atas dan bawah badan
      const top: number[] = [], low: number[] = [], norm: number[][] = [];
      body.forEach((p, i) => {
        const q = body[Math.max(0, i - 1)], r = body[Math.min(body.length - 1, i + 1)];
        const a = Math.atan2(q.y - r.y, q.x - r.x);
        const side = Math.cos(a) < 0 ? -1 : 1;
        const nx = Math.sin(a) * side, ny = -Math.cos(a) * side; // arah punggung
        const wide = 15 * (1 - i / body.length) + 2.5;
        norm.push([nx, ny, wide, Math.cos(a), Math.sin(a)]);
        top.push(p.x + nx * wide, p.y + ny * wide);
        low.push(p.x - nx * wide, p.y - ny * wide);
      });
      const under: number[] = [];
      for (let i = low.length - 2; i >= 0; i -= 2) under.push(low[i], low[i + 1]);
      neon("#ff1f4b", [...top, ...under], "#2a0314d9");

      body.forEach((p, i) => {
        const [nx, ny, wide, dx, dy] = norm[i];
        if (i % 3 === 1) neon("#ffc21a", [p.x + nx * wide, p.y + ny * wide, p.x + dx * 5, p.y + dy * 5, p.x - nx * wide, p.y - ny * wide], undefined, 1);
        if (i % 3 === 2) neon("#ff6a00", [p.x + nx * wide + dx * 5, p.y + ny * wide + dy * 5, p.x + nx * (wide + 17) - dx * 9, p.y + ny * (wide + 17) - dy * 9, p.x + nx * wide - dx * 4, p.y + ny * wide - dy * 4], "#ff1f4b66");
        if (i === 9 || i === 25) {
          const k = Math.sin(n * 5 + i) * 6;
          const fx = p.x - nx * 30 - dx * (8 + k), fy = p.y - ny * 30 - dy * (8 + k);
          // paha tebal, betis, telapak, dan cakar
          const kx = p.x - nx * 24 + dx * 8, ky = p.y - ny * 24 + dy * 8;
          neon("#ffc21a", [p.x + dx * 13, p.y + dy * 13, kx + dx * 8, ky + dy * 8, kx - dx * 8, ky - dy * 8, p.x - dx * 11, p.y - dy * 11], "#5a0a14ee");
          neon("#ffc21a", [kx + dx * 8, ky + dy * 8, fx + dx * 6, fy + dy * 6, fx - dx * 6, fy - dy * 6, kx - dx * 8, ky - dy * 8], "#5a0a14ee");
          orb(fx, fy, 5, "#ff1f4b");
          for (const c of [-13, -4, 5, 14]) neon("#35e0ff", [fx, fy, fx - nx * 11 + dx * c, fy - ny * 11 + dy * c, fx - nx * 20 + dx * (c + 7), fy - ny * 20 + dy * (c + 7)], undefined, 2.5);
        }
        if (i === body.length - 1) for (const c of [-20, -7, 7, 20]) neon("#ff6a00", [p.x, p.y, p.x - dx * 20 + nx * c * 0.4, p.y - dy * 20 + ny * c * 0.4, p.x - dx * 36 + nx * c, p.y - dy * 36 + ny * c]);
      });

      const head = body[0];
      const dir = Math.atan2(head.y - body[3].y, head.x - body[3].x);
      const jaw = 7 + Math.sin(n * 4) * 6;
      g.save();
      g.translate(head.x, head.y);
      g.rotate(dir);
      g.scale(0.82, Math.cos(dir) < 0 ? -0.82 : 0.82);
      for (let k = 0; k < 6; k++) {
        const wv = Math.sin(n * 8 + k) * 5;
        neon(k % 2 ? "#ffc21a" : "#ff1f4b", [2, -14 + k * 6, -18, -20 + k * 9 - wv, -40 - (k % 2) * 10, -26 + k * 12 + wv]);
      }
      neon("#ff1f4b", [-4, 6, 14, 5 + jaw * 0.3, 40, 9 + jaw, 30, 17 + jaw, 6, 17, -6, 12], "#3a0418");
      neon("#ffc21a", [-8, -10, 4, -19, 14, -12, 24, -13, 36, -7, 47, -9, 45, 0, 36, 2, 16, 3, 0, 8, -10, 2], "#45060fee", 2.5);
      for (let k = 0; k < 4; k++) {
        neon("#fff", [18 + k * 6, 3, 21 + k * 6, k ? 9 : 13, 23 + k * 6, 3], "#fff", 1);
        neon("#fff", [16 + k * 6, 7 + jaw * (0.4 + k * 0.17), 19 + k * 6, jaw * (0.4 + k * 0.17), 21 + k * 6, 8 + jaw * (0.4 + k * 0.17)], "#fff", 1);
      }
      neon("#ff1f4b", [2, -14, 12, -15, 24, -7], undefined, 3);
      orb(13, -8, 3.5, "#35e0ff");
      neon("#fff", [13, -11, 13, -5], undefined, 1);
      neon("#ffe9a8", [0, -15, -12, -30, -28, -32, -46, -48], undefined, 3.5);
      neon("#ffe9a8", [-20, -31, -22, -44, -18, -52], undefined, 2.5);
      const s = Math.sin(n * 4) * 9;
      neon("#35e0ff", [44, -6, 56, -22 + s, 38, -36, 8, -30 - s, -22, -22 + s], undefined, 1.5);
      neon("#35e0ff", [40, 2, 56, 18 - s, 40, 34, 10, 30 + s, -20, 36 - s], undefined, 1.5);
      g.restore();
      g.restore();
    };
    frame = requestAnimationFrame(draw);
    return () => { cancelAnimationFrame(frame); removeEventListener("resize", resize); };
  }, []);
  return (
    <>
      <canvas ref={ref} className="naga" aria-hidden="true" />
      <button type="button" className={`round naga-btn${aktif ? "" : " off"}`} aria-pressed={aktif}
        aria-label={aktif ? "Sembunyikan naga" : "Tampilkan naga"} onClick={() => setAktif(!aktif)}>🐉</button>
    </>
  );
}
