import { useCallback, useEffect, useRef, useState } from "react";
import { CelebrationOverlay } from "./components/CelebrationOverlay";
import { CountdownOverlay } from "./components/CountdownOverlay";
import {
  FireworksScene3D,
  type FireworksSceneHandle
} from "./components/FireworksScene3D";
import {
  DEFAULT_MIDNIGHT_WISH,
  DEFAULT_WISHES
} from "./data/wishes";
import { fireworksAudio } from "./utils/audio";
import { Lanterns } from "./components/Lanterns";
import { MusicPlayer } from "./components/MusicPlayer";
import { Latar } from "./components/Latar";
import { Naga } from "./components/Naga";
import { Gerbang } from "./components/Gerbang";
import "./neon.css";
import { BintangGame } from "./components/BintangGame";

// Target: 1 Januari 2027 pukul 00:00:00 WIB (UTC+7)
const TARGET_TIMESTAMP = new Date("2027-01-01T00:00:00+07:00").getTime();

function pad2(value: number): string {
  return value < 10 ? `0${value}` : String(value);
}

interface TimeParts {
  days: string;
  hours: string;
  minutes: string;
  seconds: string;
  reached: boolean;
}

function getTimeParts(nowMs: number): TimeParts {
  const diff = TARGET_TIMESTAMP - nowMs;
  if (diff <= 0) {
    return { days: "00", hours: "00", minutes: "00", seconds: "00", reached: true };
  }
  const totalSec = Math.floor(diff / 1000);
  return {
    days: pad2(Math.floor(totalSec / 86400)),
    hours: pad2(Math.floor((totalSec % 86400) / 3600)),
    minutes: pad2(Math.floor((totalSec % 3600) / 60)),
    seconds: pad2(totalSec % 60),
    reached: false
  };
}

export default function App() {
  const sceneRef = useRef<FireworksSceneHandle | null>(null);
  const wishIndexRef = useRef(0);
  const hideTimerRef = useRef<number | null>(null);
  const midnightTriggeredRef = useRef(false);

  const [wishes] = useState<string[]>(DEFAULT_WISHES);
  const [midnightWish] = useState<string>(DEFAULT_MIDNIGHT_WISH);
  const [timeParts, setTimeParts] = useState<TimeParts>(() => getTimeParts(Date.now()));
  const [isCelebrating, setIsCelebrating] = useState(false);
  const [isMidnightMode, setIsMidnightMode] = useState(false);
  const [activeWish, setActiveWish] = useState<string>(DEFAULT_WISHES[0]);
  const [burstTag, setBurstTag] = useState("DUAR! SELAMAT MENYAMBUT");
  const [flashActive, setFlashActive] = useState(false);
  const [soundOn, setSoundOn] = useState(true);
  useEffect(() => fireworksAudio.setEnabled(true), []);

  const triggerFlash = useCallback(() => {
    setFlashActive(true);
    window.setTimeout(() => setFlashActive(false), 120);
  }, []);

  const showCelebration = useCallback(
    (wishMessage: string, tag: string, permanent: boolean) => {
      if (hideTimerRef.current !== null) {
        window.clearTimeout(hideTimerRef.current);
        hideTimerRef.current = null;
      }
      setBurstTag(tag);
      setActiveWish(wishMessage);
      setIsCelebrating(true);

      if (!permanent) {
        hideTimerRef.current = window.setTimeout(() => {
          if (!midnightTriggeredRef.current) {
            setIsCelebrating(false);
          }
        }, 60000);
      }
    },
    []
  );

  const launchGrandCelebration = useCallback(
    (isAutoMidnight: boolean) => {
      const wishToDisplay = isAutoMidnight
        ? midnightWish
        : wishes[wishIndexRef.current % wishes.length];

      if (!isAutoMidnight) {
        wishIndexRef.current += 1;
      }

      const tag = isAutoMidnight
        ? "DUAR! 00:00 WIB — SELAMAT DATANG"
        : "DUAR! SELAMAT MENYAMBUT";

      if (sceneRef.current) {
        sceneRef.current.launchGrandFinale(() => {
          showCelebration(wishToDisplay, tag, isAutoMidnight);
        });
      } else {
        showCelebration(wishToDisplay, tag, isAutoMidnight);
      }
    },
    [midnightWish, showCelebration, wishes]
  );

  // Hitung mundur live 1 detik sekali
  useEffect(() => {
    const tick = () => {
      const now = Date.now();
      const parts = getTimeParts(now);
      setTimeParts(parts);

      if (parts.reached && !midnightTriggeredRef.current) {
        midnightTriggeredRef.current = true;
        setIsMidnightMode(true);
        launchGrandCelebration(true);
      }
    };

    tick();
    const id = window.setInterval(tick, 1000);
    return () => window.clearInterval(id);
  }, [launchGrandCelebration]);

  useEffect(() => {
    return () => {
      if (hideTimerRef.current !== null) {
        window.clearTimeout(hideTimerRef.current);
      }
    };
  }, []);

  const handleToggleSound = () => {
    const next = !soundOn;
    setSoundOn(next);
    fireworksAudio.setEnabled(next);
  };

  const handleLaunchClick = () => {
    fireworksAudio.unlock();
    launchGrandCelebration(false);
  };

  return (
    <div className="app-root">
      <FireworksScene3D
        ref={sceneRef}
        onFirstInteract={() => fireworksAudio.unlock()}
        onFlash={triggerFlash}
        isMidnightMode={isMidnightMode}
      />

      <div
        className={`flash-overlay${flashActive ? " active" : ""}`}
        aria-hidden="true"
      />
      <div className="horizon-glow" aria-hidden="true" />

      <button
        type="button"
        className="sound-btn"
        onClick={handleToggleSound}
        aria-label={soundOn ? "Matikan suara" : "Aktifkan suara"}
        title="Suara"
      >
        {soundOn ? "🔊" : "🔇"}
      </button>

      <Lanterns />
      <MusicPlayer muted={!soundOn} />
      <BintangGame />
      <Latar />
      <Naga />
      <Gerbang />

      <main className="stage">
        <CountdownOverlay
          days={timeParts.days}
          hours={timeParts.hours}
          minutes={timeParts.minutes}
          seconds={timeParts.seconds}
          hidden={isCelebrating}
        />

        <CelebrationOverlay
          visible={isCelebrating}
          onDone={() => setIsCelebrating(false)}
          tag={burstTag}
          wish={activeWish}
        />
      </main>

      <footer className="controls">
        <button
          type="button"
          className="launch-btn"
          onClick={handleLaunchClick}
          aria-label="Luncurkan kembang api besar dan tampilkan ucapan Tahun Baru 2027"
        >
          <span className="launch-emoji" aria-hidden="true">🎆</span>
        </button>
        <p className="hint-text">
          Ketuk layar untuk kembang api 3D &bull; Tekan 🎆 untuk pesta
        </p>
      </footer>
    </div>
  );
}
