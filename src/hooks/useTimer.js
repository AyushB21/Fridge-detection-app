import { useCallback, useEffect, useRef, useState } from 'react';

const CIRCUMFERENCE = 2 * Math.PI * 85; // radius 85 -> ~534

function playTick() {
  try {
    const ctx = new (window.AudioContext || window.webkitAudioContext)();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.frequency.setValueAtTime(800, ctx.currentTime);
    gain.gain.setValueAtTime(0.05, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.05);
    osc.start();
    osc.stop(ctx.currentTime + 0.06);
  } catch { /* ignore */ }
}

/** Countdown timer with a radial-progress offset and audio cues. */
export function useTimer(totalSeconds = 600) {
  const [secondsLeft, setSecondsLeft] = useState(totalSeconds);
  const [isRunning, setIsRunning] = useState(false);
  const intervalRef = useRef(null);
  const alertRef = useRef(null);

  const clear = () => {
    if (intervalRef.current) {
      clearInterval(intervalRef.current);
      intervalRef.current = null;
    }
  };

  const start = useCallback(() => {
    if (intervalRef.current) return;
    setIsRunning(true);
    intervalRef.current = setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          clear();
          setIsRunning(false);
          if (alertRef.current) alertRef.current.play().catch(() => {});
          try { window.alert('🔔 10 minutes are up! Time to plate your dish!'); } catch { /* ignore */ }
          return 0;
        }
        if (prev <= 11) playTick();
        return prev - 1;
      });
    }, 1000);
  }, []);

  const pause = useCallback(() => {
    clear();
    setIsRunning(false);
  }, []);

  const reset = useCallback(() => {
    clear();
    setIsRunning(false);
    setSecondsLeft(totalSeconds);
  }, [totalSeconds]);

  useEffect(() => () => clear(), []);

  const mins = Math.floor(secondsLeft / 60).toString().padStart(2, '0');
  const secs = (secondsLeft % 60).toString().padStart(2, '0');
  const percent = secondsLeft / totalSeconds;
  const offset = CIRCUMFERENCE * (1 - percent);
  const phase = percent <= 0.1 ? 'danger' : percent <= 0.3 ? 'warning' : 'normal';

  return {
    display: `${mins}:${secs}`,
    secondsLeft,
    isRunning,
    start,
    pause,
    reset,
    offset,
    circumference: CIRCUMFERENCE,
    phase,
    alertRef,
  };
}
