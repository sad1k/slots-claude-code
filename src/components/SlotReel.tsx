import { useState, useEffect, useRef, useCallback } from 'react';
import type { ReelSymbol } from '../types/tokens';
import './SlotReel.css';

const SYMBOLS: ReelSymbol[] = ['🔥', '💰', '⚡', '🎰', '💎', '🚀', '🤖', '🧠'];

interface SlotReelProps {
  spinning: boolean;
  stopDelay: number;
  tokenValue?: number;
  reelIndex: number;
}

export function SlotReel({ spinning, stopDelay, tokenValue, reelIndex }: SlotReelProps) {
  const [currentSymbolIndex, setCurrentSymbolIndex] = useState(0);
  const [isSpinning, setIsSpinning] = useState(false);
  const [isStopping, setIsStopping] = useState(false);
  const intervalRef = useRef<ReturnType<typeof setInterval>>();
  const spinSpeed = useRef(50);

  const getSymbolByTokens = useCallback((tokens: number): number => {
    if (tokens === 0) return 0;
    return Math.abs(tokens * (reelIndex + 1) * 7) % SYMBOLS.length;
  }, [reelIndex]);

  useEffect(() => {
    if (spinning && !isSpinning) {
      setIsSpinning(true);
      setIsStopping(false);
      spinSpeed.current = 50;

      intervalRef.current = setInterval(() => {
        setCurrentSymbolIndex((prev) => (prev + 1) % SYMBOLS.length);
      }, spinSpeed.current);

      // Schedule stop
      setTimeout(() => {
        setIsStopping(true);

        // Slow down gradually
        let speed = 50;
        const slowDown = () => {
          if (intervalRef.current) clearInterval(intervalRef.current);
          speed += 40;

          if (speed > 300) {
            // Final stop
            const finalIndex = tokenValue ? getSymbolByTokens(tokenValue) : Math.floor(Math.random() * SYMBOLS.length);
            setCurrentSymbolIndex(finalIndex);
            setIsSpinning(false);
            setIsStopping(false);
            return;
          }

          intervalRef.current = setInterval(() => {
            setCurrentSymbolIndex((prev) => (prev + 1) % SYMBOLS.length);
          }, speed);

          setTimeout(slowDown, speed * 3);
        };
        slowDown();
      }, stopDelay);
    }

    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current);
    };
  }, [spinning, stopDelay, tokenValue, isSpinning, getSymbolByTokens]);

  const prevSymbol = SYMBOLS[(currentSymbolIndex - 1 + SYMBOLS.length) % SYMBOLS.length];
  const currentSymbol = SYMBOLS[currentSymbolIndex];
  const nextSymbol = SYMBOLS[(currentSymbolIndex + 1) % SYMBOLS.length];

  return (
    <div className={`slot-reel ${isSpinning ? 'spinning' : ''} ${isStopping ? 'stopping' : ''}`}>
      <div className="reel-window">
        <div className="reel-blur-top" />
        <div className={`reel-strip ${isSpinning ? 'animate' : ''}`}>
          <div className="reel-symbol faded">{prevSymbol}</div>
          <div className="reel-symbol active">{currentSymbol}</div>
          <div className="reel-symbol faded">{nextSymbol}</div>
        </div>
        <div className="reel-blur-bottom" />
        <div className="reel-highlight" />
      </div>
    </div>
  );
}
