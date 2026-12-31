export function PopupBintang({ jumlah }: { jumlah: number }) {
  if (!jumlah) return null;
  return (
    <div key={jumlah} className="popup-bintang" role="status">
      <style>{`
        .popup-bintang{position:fixed;left:0;right:0;top:44%;z-index:13;pointer-events:none;text-align:center;font:800 24px system-ui;color:#ffe08a;text-shadow:0 0 14px #ff8a3d,0 2px 4px #000;opacity:0;animation:popBintang .9s ease-out}
        @keyframes popBintang{0%{opacity:0;transform:scale(.4)}25%{opacity:1;transform:scale(1.2)}70%{opacity:1;transform:scale(1)}100%{opacity:0;transform:translateY(-50px)}}
      `}</style>
      ✨ {jumlah} bintang ditangkap ✨
    </div>
  );
}
