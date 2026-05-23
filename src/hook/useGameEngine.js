import { useCallback, useEffect, useRef, useState } from "react";
import {
  AUTO_PLAY_INTERVAL_MS,
  DEFAULT_POINTS,
  DOT_SIZE,
  FADE_DELAY_MS,
  FALLBACK_AREA_HEIGHT,
  FALLBACK_AREA_WIDTH,
  TIMER_TICK_MS,
} from "../constrants/game.constrants";

function generateDots(count, areaW, areaH) {
  return Array.from({ length: count }, (_, i) => ({
    num: i + 1,
    x: Math.random() * (areaW - DOT_SIZE),
    y: Math.random() * (areaH - DOT_SIZE),
    size: DOT_SIZE,
    state: "idle",
  }));
}

export default function useGameEngine() {
  const [points, setPoints] = useState(DEFAULT_POINTS);
  const [dots, setDots] = useState([]);
  const [nextNum, setNextNum] = useState(1);
  const [elapsed, setElapsed] = useState(0);
  const [status, setStatus] = useState("idle");
  const [autoPlay, setAutoPlay] = useState(false);
  const [disappearCount, setDisapearCount] = useState(0);
  const [totalDots, setTotalDots] = useState(0);

  const areaRef = useRef(null);
  const timerRef = useRef(null);
  const autoRef = useRef(null);
  const fadeTimeoutsRef = useRef(new Set());
  const nextNumRef = useRef(1);
  const statusRef = useRef("idle");
  const autoPlayRef = useRef(false);
  const elapsedRef = useRef(0);
  const disappearRef = useRef(0);
  const totalRef = useRef(0);

  useEffect(() => {
    nextNumRef.current = nextNum;
  }, [nextNum]);
  useEffect(() => {
    statusRef.current = status;
  }, [status]);
  useEffect(() => {
    autoPlayRef.current = autoPlay;
  }, [autoPlay]);
  useEffect(() => {
    disappearRef.current = disappearCount;
  }, [disappearCount]);
  useEffect(() => {
    totalRef.current = totalDots;
  }, [totalDots]);

  const stopTimer = useCallback(() => {
    clearInterval(timerRef.current);
    timerRef.current = null;
  }, []);

  const stopAuto = useCallback(() => {
    clearTimeout(autoRef.current);
    autoRef.current = null;
  }, []);

  const clearFadeTimeouts = useCallback(() => {
    fadeTimeoutsRef.current.forEach((timeoutId) => {
      clearTimeout(timeoutId);
    });
    fadeTimeoutsRef.current.clear();
  }, []);

  const handleDotDisappear = useCallback(() => {
    const newCount = disappearRef.current + 1;
    setDisapearCount(newCount);
    disappearRef.current = newCount;
    if (newCount === totalRef.current) {
      stopTimer();
      stopAuto();
      setStatus("cleared");
      statusRef.current = "cleared";
    }
  }, [stopAuto, stopTimer]);

  const clickDot = useCallback(
    (num) => {
      if (statusRef.current !== "playing") return;
      if (num !== nextNumRef.current) {
        stopTimer();
        stopAuto();
        clearFadeTimeouts();
        setStatus("gameover");
        statusRef.current = "gameover";
        setDots((prev) =>
          prev.map((d) =>
            d.num === num
              ? { ...d, state: "clicked", remainingTime: FADE_DELAY_MS / 1000 }
              : d,
          ),
        );
        return;
      }
      setDots((prev) =>
        prev.map((d) =>
          d.num === num
            ? { ...d, state: "clicked", remainingTime: FADE_DELAY_MS / 1000 }
            : d,
        ),
      );

      const newNext = nextNumRef.current + 1;
      setNextNum(newNext);
      nextNumRef.current = newNext;

      const fadeTimeoutId = setTimeout(() => {
        setDots((prev) =>
          prev.map((d) => (d.num === num ? { ...d, state: "gone" } : d)),
        );
        fadeTimeoutsRef.current.delete(fadeTimeoutId);
        handleDotDisappear();
      }, FADE_DELAY_MS);

      fadeTimeoutsRef.current.add(fadeTimeoutId);
    },
    [handleDotDisappear, stopAuto, stopTimer],
  );

  const scheduleAuto = useCallback(() => {
    if (!autoPlayRef.current || statusRef.current !== "playing") return;
    autoRef.current = setTimeout(() => {
      if (!autoPlayRef.current || statusRef.current !== "playing") return;
      clickDot(nextNumRef.current);
      scheduleAuto();
    }, AUTO_PLAY_INTERVAL_MS);
  }, [clickDot]);

  const startGame = useCallback(() => {
    stopTimer();
    stopTimer();
    clearFadeTimeouts();

    const area = areaRef.current;
    const areaW = area ? area.clientWidth : FALLBACK_AREA_WIDTH;
    const areaH = area ? area.clientHeight : FALLBACK_AREA_HEIGHT;
    const count = points;
    const newDots = generateDots(count, areaW, areaH);

    nextNumRef.current = 1;
    statusRef.current = "playing";
    disappearRef.current = 0;
    totalRef.current = count;
    elapsedRef.current = 0;

    setDots(newDots);
    setNextNum(1);
    setStatus("playing");
    setElapsed(0);
    setDisapearCount(0);
    setTotalDots(count);

    timerRef.current = setInterval(() => {
      elapsedRef.current = Math.round((elapsedRef.current + 0.1) * 10) / 10;
      setElapsed(elapsedRef.current);

      setDots((prevDots) =>
        prevDots.map((d) => {
          if (d.state === "clicked" && d.remainingTime !== undefined) {
            const nextRemaining = Math.max(
              0,
              Math.round((d.remainingTime - 0.1) * 10) / 10,
            );
            return { ...d, remainingTime: nextRemaining };
          }
          return d;
        }),
      );
    }, TIMER_TICK_MS);

    if (autoPlayRef.current) {
      setTimeout(scheduleAuto, TIMER_TICK_MS);
    }
  }, [clearFadeTimeouts, points, scheduleAuto, stopAuto, stopTimer]);

  const toggleAuto = useCallback(() => {
    const next = !autoPlayRef.current;
    autoPlayRef.current = next;
    setAutoPlay(next);
    if (next && statusRef.current === "playing") {
      scheduleAuto();
    } else {
      stopAuto();
    }
  }, [scheduleAuto, stopAuto]);

  const handlePointsChange = useCallback((event) => {
    setPoints(Number(event.target.value));
  }, []);

  useEffect(
    () => () => {
      stopTimer();
      stopAuto();
      clearFadeTimeouts();
    },
    [clearFadeTimeouts, stopAuto, stopTimer],
  );

  return {
    points,
    dots,
    nextNum,
    elapsed,
    status,
    autoPlay,
    totalDots,
    areaRef,
    startGame,
    toggleAuto,
    clickDot,
    handlePointsChange,
  };
}
