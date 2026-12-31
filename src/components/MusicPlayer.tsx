import { useEffect, useRef, useState, type ChangeEvent } from "react";

export function MusicPlayer({ muted }: { muted: boolean }) {
  const audio = useRef<HTMLAudioElement>(null);
  const url = useRef("");
  const [playing, setPlaying] = useState(false);
  const [title, setTitle] = useState("Lagu tahun baru");

  const play = () => void audio.current?.play().catch(() => {});

  useEffect(() => {
    play();
    // Browser HP baru mengizinkan suara setelah layar disentuh
    window.addEventListener("click", play, { once: true });
    return () => {
      window.removeEventListener("click", play);
      URL.revokeObjectURL(url.current);
    };
  }, []);

  const pick = (e: ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    if (!f || !audio.current) return;
    URL.revokeObjectURL(url.current);
    url.current = URL.createObjectURL(f);
    audio.current.src = url.current;
    setTitle(f.name);
    play();
  };

  return (
    <div className={`player${playing ? " on" : ""}`}>
      <audio muted={muted} ref={audio} src="/lagu.mp3" loop onPlay={() => setPlaying(true)} onPause={() => setPlaying(false)} />
      <button type="button" className="disc" aria-label={playing ? "Jeda lagu" : "Putar lagu"}
        onClick={(e) => { e.stopPropagation(); playing ? audio.current?.pause() : play(); }}>
        {playing ? "❚❚" : "▶"}
      </button>
      <label>
        <span>{title}</span>
        <b>Ganti lagu</b>
        <input type="file" accept="audio/*" hidden onChange={pick} />
      </label>
    </div>
  );
}
