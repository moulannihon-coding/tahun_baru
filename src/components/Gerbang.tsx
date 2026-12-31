import React, { useState } from 'react';

// Layar "Sentuh untuk masuk" + tombol keluar untuk kembali ke sana
export function Gerbang() {
  const [open, setOpen] = useState(true);
  const lagu = () => document.querySelector("audio");

  return (
    <>
      <style>{`
        .round.naga-btn.naga-btn,.round.keluar-btn{top:calc(21px + env(safe-area-inset-top));width:42px;height:42px;padding:0;font-size:19px}
        .round.naga-btn.naga-btn{right:76px}
        .round.keluar-btn{right:128px;color:#fff;border-color:#ff2e9a;box-shadow:0 0 12px #ff2e9aaa}
        .player.player{max-width:calc(100% - 188px)}
      `}</style>
      <button type="button" className="round keluar-btn" aria-label="Kembali ke layar awal"
        onClick={(e) => { e.stopPropagation(); lagu()?.pause(); setOpen(true); }}>⏻</button>
      {open && (
        <button type="button" className="gerbang"
          onClick={() => { void lagu()?.play().catch(() => {}); setOpen(false); }}>
          <b>2027</b>
          <span>Sentuh untuk masuk</span>
        </button>
      )}
    </>
  );
}
