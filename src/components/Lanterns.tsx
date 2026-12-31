import { useEffect, useRef, useState } from "react";
import "../lentera.css";
import "../sentuh.css";

type Wish = { id: string; uid?: string; name: string; text: string };
const key = (w: Wish) => w.uid || w.name;
// Satu lentera per pengguna: yang baru menggantikan yang lama
const merge = (list: Wish[], w: Wish) => [...list.filter((i) => key(i) !== key(w)), w];
// kunci rahasia milik HP ini, dipakai server untuk mengenali pemilik lentera
function myId() {
  try {
    let id = localStorage.getItem("uid");
    if (!id) localStorage.setItem("uid", (id = Math.random().toString(36).slice(2, 12)));
    return id;
  } catch {
    return Math.random().toString(36).slice(2, 12);
  }
}
const API = "/api/lentera";

export function Lanterns() {
  const [wishes, setWishes] = useState<Wish[]>([]);
  const [turn, setTurn] = useState(0);
  const uid = useRef("");
  const [me, setMe] = useState("");
  const [pilih, setPilih] = useState<Wish | null>(null);
  const [susut, setSusut] = useState<string[]>([]);
  const [sembunyi, setSembunyi] = useState<string[]>([]);
  const [online, setOnline] = useState(0);
  const [open, setOpen] = useState(false);
  const [name, setName] = useState("");
  const [text, setText] = useState("");
  const [ready, setReady] = useState(false);

  // ambil lentera terbaru tiap 6 detik (hanya saat halaman terlihat)
  const muat = async () => {
    try {
      const res = await fetch(API, { headers: { "x-key": uid.current }, cache: "no-store" });
      if (!res.ok) throw new Error();
      const d = await res.json();
      setMe(d.me);
      setOnline(d.online);
      setWishes(d.items);
      setReady(true);
    } catch {
      setReady(false);
    }
  };

  useEffect(() => {
    uid.current = myId();
    muat();
    const poll = window.setInterval(() => !document.hidden && muat(), 6000);
    const loop = window.setInterval(() => setTurn((t) => t + 1), 15000);
    return () => { clearInterval(poll); clearInterval(loop); };
  }, []);

  const submit = async () => {
    if (!text.trim()) return;
    const res = await fetch(API, { method: "POST", body: JSON.stringify({ key: uid.current, name, text }) }).catch(() => null);
    if (!res?.ok) return; // tulisan tetap ada supaya bisa dicoba lagi
    const { item } = await res.json();
    setWishes((l) => merge(l, item));
    setText("");
    setOpen(false);
  };

  const list = wishes.filter((w) => !sembunyi.includes(key(w)));
  const n = list.length;
  const shown = n <= 6 ? list : Array.from({ length: 6 }, (_, i) => list[(turn + i) % n]);

  const hapus = () => {
    if (!pilih) return;
    const k = key(pilih);
    setPilih(null);
    if (k === me) {
      setSusut((l) => [...l, k]);
      window.setTimeout(async () => {
        await fetch(API, { method: "DELETE", headers: { "x-key": uid.current } }).catch(() => null);
        await muat();
        setSusut((l) => l.filter((i) => i !== k));
      }, 700);
    } else {
      setSusut((l) => [...l, k]);
      window.setTimeout(() => setSembunyi((l) => [...l, k]), 700);
    }
  };

  return (
    <>
      <div className="sky">
        {shown.map((w) => {
          // Jalur terbang tetap untuk tiap pengguna, keluar layar lalu kembali
          const h = [...key(w)].reduce((t, c) => (t * 31 + c.charCodeAt(0)) % 9973, 7);
          return (
            <div key={key(w)} className="drift-x" style={{ animationDuration: `${32 + (h % 15)}s`, animationDelay: `-${h % 23}s` }}>
              <div className="drift-y" style={{ animationDuration: `${41 + (h % 17)}s`, animationDelay: `-${h % 29}s` }}>
                <div className={`lantern${susut.includes(key(w)) ? " susut" : ""}`} onClick={() => setPilih(w)}>
                  <p>{w.text}</p>
                  <small>{w.name}</small>
                </div>
              </div>
            </div>
          );
        })}
      </div>
      {pilih && (
        <div className="baca" role="dialog">
          <small>Harapan dari</small>
          <b>{pilih.name}</b>
          <p>{pilih.text}</p>
          <button type="button" onClick={hapus}>{key(pilih) === me ? "Hapus lentera" : "Sembunyikan"}</button>
          <button type="button" className="tutup" onClick={() => setPilih(null)}>Tutup</button>
        </div>
      )}
      <div className="online">{ready ? `${online} orang online` : "Menyambungkan…"}</div>
      <button type="button" className="round wish-btn" onClick={() => setOpen(!open)} aria-label="Tulis harapan">🏮</button>
      {open && (
        <div className="sheet">
          <input value={name} maxLength={18} placeholder="Namamu" onChange={(e) => setName(e.target.value)} />
          <textarea value={text} maxLength={120} rows={3} placeholder="Tulis doa atau harapanmu untuk 2027" onChange={(e) => setText(e.target.value)} />
          <button type="button" disabled={!ready || !text.trim()} onClick={submit}>Terbangkan lentera</button>
        </div>
      )}
    </>
  );
}
