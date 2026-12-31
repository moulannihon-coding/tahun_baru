import { useEffect, useRef, useState } from "react";
import "../menggila.css";

interface Props { visible: boolean; tag: string; wish: string; onDone: () => void }

const slides = [
  { title: "Selamat Tahun Baru", text: "Malam menutup bukunya perlahan, dan langit menulis halaman pertama dengan cahaya. Selamat datang, 2027." },
  { title: "Sebait Doa", text: "Semoga sehat memelukmu, rezeki mengetuk pintumu, dan hatimu menemukan teduh yang tak lekas pergi." },
  { title: "Selangit Harapan", text: "Biar yang patah tumbuh kembali, yang jauh mendekat, dan mimpimu terbang setinggi lentera malam ini." }
];

export function CelebrationOverlay({ visible, tag, onDone }: Props) {
  const [step, setStep] = useState(0);
  const startX = useRef(0);
  // lewat slide terakhir = selesai, tidak mengulang
  const go = (d: number) => {
    if (step + d > 2) return onDone();
    setStep(Math.max(0, step + d));
  };

  useEffect(() => setStep(0), [visible]);
  // setiap digeser, hitungan otomatis mulai lagi dari awal
  useEffect(() => {
    if (!visible) return;
    const id = window.setTimeout(() => go(1), 5500);
    return () => clearTimeout(id);
  }, [visible, step]);

  return (
    <section className={`celebration-panel${visible ? " geser" : " hidden"}`} aria-live="polite"
      onPointerDown={(e) => { startX.current = e.clientX; }}
      onPointerUp={(e) => go(e.clientX - startX.current > 30 ? -1 : 1)}>
      <p className="burst-tag">{tag}</p>
      <h2 className="celebration-title">HAPPY NEW YEAR 2027</h2>
      <div key={step} className={`wish-card slide-${step}`}>
        <b className="slide-title">{slides[step].title}</b>
        <p className="wish-text">{slides[step].text}</p>
      </div>
      <div className="dots">
        {slides.map((s, i) => <i key={s.title} className={i === step ? "on" : ""} />)}
      </div>
      <small>{step === 2 ? "ketuk untuk selesai ✓" : "geser atau ketuk untuk lanjut ›"}</small>
    </section>
  );
}
