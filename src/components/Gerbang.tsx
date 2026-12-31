import React, { useState } from 'react';

// Layar "Sentuh untuk masuk" + tombol keluar untuk kembali ke sana
export function Gerbang() {
  const [open, setOpen] = useState(true);
  const lagu = () => document.querySelector("audio");

  return (
    <>
      <style>{`
        /* tiga tombol dan pemutar lagu sejajar: titik tengah sama */
        .sound-btn.sound-btn,.round.naga-btn.naga-btn,.round.keluar-btn{box-sizing:border-box;top:calc(19px + env(safe-area-inset-top));width:42px;height:42px;padding:0;display:flex;align-items:center;justify-content:center;font-size:19px;line-height:1}
        .sound-btn.sound-btn{right:16px}
        .round.naga-btn.naga-btn{right:66px}
        .round.keluar-btn{right:116px;color:#fff;border-color:#ff2e9a;box-shadow:0 0 12px #ff2e9aaa}
        .player.player{box-sizing:border-box;top:calc(17px + env(safe-area-inset-top));height:46px;padding-top:0;padding-bottom:0;max-width:calc(100% - 176px)}
      `}</style>
      <button type="button" className="round keluar-btn" aria-label="Kembali ke layar awal"
        onClick={(e) => { e.stopPropagation(); lagu()?.pause(); setOpen(true); }}>
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9" />
        </svg>
      </button>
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
