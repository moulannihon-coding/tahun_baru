import { useState } from "react";

// Sentuhan ini yang membuat browser mengizinkan lagu berbunyi
export function Gerbang() {
  const [open, setOpen] = useState(true);
  if (!open) return null;
  return (
    <button type="button" className="gerbang" onClick={() => setOpen(false)}>
      <b>2027</b>
      <span>Sentuh untuk masuk</span>
    </button>
  );
}
