import { useState, useEffect, useCallback, useRef } from 'react';
import { SlotReel } from './SlotReel';
import { TokenDisplay } from './TokenDisplay';
import { useWebSocket } from '../hooks/useWebSocket';
import type { ConnectionStatus } from '../types/tokens';
import './SlotMachine.css';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3001';
const REEL_COUNT = 3;

export function SlotMachine() {
  const { status, lastEvent, sessionStats, connect } = useWebSocket();
  const [spinning, setSpinning] = useState(false);
  const [spinKey, setSpinKey] = useState(0);
  const [showWin, setShowWin] = useState(false);
  const prevEventCount = useRef(sessionStats.eventCount);

  // Auto-spin when a new token event arrives
  useEffect(() => {
    if (lastEvent && sessionStats.eventCount > prevEventCount.current) {
      prevEventCount.current = sessionStats.eventCount;
      triggerSpin();
    }
  }, [lastEvent, sessionStats.eventCount]);

  const triggerSpin = useCallback(() => {
    if (spinning) return;
    setSpinning(true);
    setShowWin(false);
    setSpinKey((k) => k + 1);

    // Stop after the last reel finishes
    const totalDuration = 800 + (REEL_COUNT - 1) * 400 + 600;
    setTimeout(() => {
      setSpinning(false);
      setShowWin(true);
      setTimeout(() => setShowWin(false), 2000);
    }, totalDuration);
  }, [spinning]);

  const handleDemoSpin = async () => {
    try {
      await fetch(`${API_URL}/api/demo-spin`, { method: 'POST' });
    } catch {
      // If server is down, do a local spin
      triggerSpin();
    }
  };

  const handleReset = async () => {
    try {
      await fetch(`${API_URL}/api/reset`, { method: 'POST' });
    } catch { /* ignore */ }
  };

  return (
    <div className="slot-machine-container">
      <div className="neon-frame">
        {/* Top marquee */}
        <div className="marquee">
          <div className="marquee-lights">
            {Array.from({ length: 20 }).map((_, i) => (
              <div key={i} className={`marquee-bulb bulb-${i % 3}`} />
            ))}
          </div>
          <h1 className="machine-title">CLAUDE TOKENS</h1>
          <div className="machine-subtitle">SLOT MACHINE</div>
        </div>

        {/* Reels */}
        <div className="reels-container">
          <div className="reels-frame">
            {Array.from({ length: REEL_COUNT }).map((_, i) => (
              <SlotReel
                key={`reel-${i}-${spinKey}`}
                spinning={spinning}
                stopDelay={800 + i * 400}
                tokenValue={lastEvent?.data.total_tokens}
                reelIndex={i}
              />
            ))}
          </div>

          {/* Win line */}
          <div className="win-line" />

          {/* Win animation */}
          {showWin && lastEvent && (
            <div className="win-overlay">
              <div className="win-text">
                <span className="win-tokens">{lastEvent.data.total_tokens.toLocaleString()}</span>
                <span className="win-label">TOKENS BURNED!</span>
              </div>
            </div>
          )}
        </div>

        {/* Controls */}
        <div className="controls">
          <button
            className={`spin-button ${spinning ? 'disabled' : ''}`}
            onClick={handleDemoSpin}
            disabled={spinning}
          >
            <span className="btn-text">{spinning ? 'SPINNING...' : 'DEMO SPIN'}</span>
            <div className="btn-glow" />
          </button>

          <button className="reset-button" onClick={handleReset}>
            RESET
          </button>
        </div>

        {/* Connection status */}
        <ConnectionIndicator status={status} onReconnect={connect} />

        {/* Token display */}
        <TokenDisplay lastEvent={lastEvent} sessionStats={sessionStats} />

        {/* Event log */}
        {sessionStats.events.length > 0 && (
          <div className="event-log">
            <div className="log-title">BURN LOG</div>
            <div className="log-entries">
              {sessionStats.events.slice().reverse().slice(0, 5).map((evt, i) => (
                <div key={i} className="log-entry">
                  <span className="log-time">
                    {new Date(evt.timestamp).toLocaleTimeString()}
                  </span>
                  <span className="log-tokens">
                    +{evt.data.total_tokens.toLocaleString()}
                  </span>
                  {evt.data.tool_name && (
                    <span className="log-tool">{evt.data.tool_name}</span>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

function ConnectionIndicator({ status, onReconnect }: { status: ConnectionStatus; onReconnect: () => void }) {
  return (
    <div className={`connection-status ${status}`}>
      <div className={`status-dot ${status}`} />
      <span className="status-text">
        {status === 'connected' && 'LINKED TO SERVER'}
        {status === 'connecting' && 'CONNECTING...'}
        {status === 'disconnected' && (
          <>
            OFFLINE
            <button className="reconnect-btn" onClick={onReconnect}>RETRY</button>
          </>
        )}
      </span>
    </div>
  );
}
