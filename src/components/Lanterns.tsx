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
const URL_WS = process.env.NEXT_PUBLIC_WS_URL || `ws://${location.hostname}:8080`;

export function Lanterns() {
  const ws = useRef<WebSocket | null>(null);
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

  useEffect(() => {
    uid.current = myId();
    let stop = false;
    let retry = 0;
    const connect = () => {
      const s = new WebSocket(URL_WS);
      ws.current = s;
      s.onopen = () => {
        setReady(true);
        s.send(JSON.stringify({ type: "hello", key: uid.current }));
      };
      s.onmessage = (e) => {
        const d = JSON.parse(e.data);
        if (d.type === "online") setOnline(d.count);
        if (d.type === "me") setMe(d.uid);
        if (d.type === "remove") {
          setSusut((l) => [...l, d.uid]);
          window.setTimeout(() => {
            setWishes((l) => l.filter((w) => key(w) !== d.uid));
            setSusut((l) => l.filter((k) => k !== d.uid));
          }, 700);
        }
        if (d.type === "history") setWishes((d.items as Wish[]).reduce(merge, [] as Wish[]));
        if (d.type === "wish") setWishes((list) => merge(list, d.item));
      };
      s.onclose = () => {
        setReady(false);
        if (!stop) retry = window.setTimeout(connect, 3000);
      };
    };
    connect();
    // Kalau pengguna lebih dari 8, lentera bergantian tampil
    const loop = window.setInterval(() => setTurn((t) => t + 1), 15000);
    return () => {
      stop = true;
      clearTimeout(retry);
      clearInterval(loop);
      ws.current?.close();
    };
  }, []);

  const submit = () => {
    if (!text.trim() || ws.current?.readyState !== 1) return;
    ws.current.send(JSON.stringify({ key: uid.current, name, text }));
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
      ws.current?.send(JSON.stringify({ type: "delete", key: uid.current }));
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
