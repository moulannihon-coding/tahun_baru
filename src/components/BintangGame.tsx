import { useEffect, useState } from "react";
import { PopupBintang } from "./PopupBintang";
import "../latar.css";

export function BintangGame() {
  const [playing, setPlaying] = useState(false);
  const [done, setDone] = useState(false);
  const [score, setScore] = useState(0);
  const [pos, setPos] = useState({ x: 45, y: 40, n: 0 });
  const move = () => setPos((p) => ({ x: 8 + Math.random() * 72, y: 24 + Math.random() * 46, n: p.n + 1 }));

  // pindah tempat tiap 2,6 detik bila tidak ditangkap
  useEffect(() => {
    if (!playing) return;
    const id = window.setTimeout(move, 2600);
    return () => clearTimeout(id);
  }, [playing, pos.n]);

  const toggle = () => {
    if (playing) { setPlaying(false); setDone(true); return; }
    setScore(0); setDone(false); setPlaying(true); move();
  };

  return (
    <>
      <button type="button" className="round game-btn" onClick={toggle} aria-label={playing ? "Selesai" : "Main"}>
        {playing ? "⏹" : "⭐"}
      </button>
      {playing && (
        <>
          <button type="button" key={pos.n} className="bintang" style={{ left: `${pos.x}%`, top: `${pos.y}%` }}
            onPointerDown={() => { setScore((s) => s + 1); move(); }} aria-label="Tangkap">🌟</button>
          <PopupBintang jumlah={score} />
        </>
      )}
      {done && (
        <div className="total" role="dialog">
          <span>Total Bintang</span>
          <b>⭐ {score}</b>
          <button type="button" onClick={() => setDone(false)}>Tutup</button>
        </div>
      )}
    </>
  );
}
