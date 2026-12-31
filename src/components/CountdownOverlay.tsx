interface CountdownOverlayProps {
  days: string;
  hours: string;
  minutes: string;
  seconds: string;
  hidden: boolean;
}

export function CountdownOverlay({
  days,
  hours,
  minutes,
  seconds,
  hidden
}: CountdownOverlayProps) {
  return (
    <section
      className={`countdown-panel${hidden ? " dimmed" : ""}`}
      aria-live="polite"
    >
      <p className="eyebrow">HITUNG MUNDUR WIB</p>
      <h1 className="year-heading">2027</h1>

      <div
        className="timer-grid"
        role="timer"
        aria-label="Waktu tersisa menuju 1 Januari 2027 pukul 00:00 WIB"
      >
        <div className="time-box">
          <span className="time-value">{days}</span>
          <span className="time-label">Hari</span>
        </div>
        <span className="time-sep" aria-hidden="true">:</span>
        <div className="time-box">
          <span className="time-value">{hours}</span>
          <span className="time-label">Jam</span>
        </div>
        <span className="time-sep" aria-hidden="true">:</span>
        <div className="time-box">
          <span className="time-value">{minutes}</span>
          <span className="time-label">Menit</span>
        </div>
        <span className="time-sep" aria-hidden="true">:</span>
        <div className="time-box">
          <span className="time-value">{seconds}</span>
          <span className="time-label">Detik</span>
        </div>
      </div>

      <p className="target-note">1 Januari 2027 &bull; 00:00 WIB</p>
    </section>
  );
}
