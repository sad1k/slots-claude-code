import type { TokenEvent, SessionStats } from '../types/tokens';
import './TokenDisplay.css';

interface TokenDisplayProps {
  lastEvent: TokenEvent | null;
  sessionStats: SessionStats;
}

function formatNumber(n: number): string {
  if (n >= 1_000_000) return (n / 1_000_000).toFixed(1) + 'M';
  if (n >= 1_000) return (n / 1_000).toFixed(1) + 'K';
  return n.toLocaleString();
}

export function TokenDisplay({ lastEvent, sessionStats }: TokenDisplayProps) {
  return (
    <div className="token-display">
      <div className="token-scoreboard">
        <div className="score-header">
          <span className="score-title">TOKEN SCOREBOARD</span>
          <div className="score-divider" />
        </div>

        <div className="score-grid">
          <div className="score-item">
            <span className="score-label">INPUT</span>
            <span className="score-value input">{formatNumber(sessionStats.totalInputTokens)}</span>
          </div>
          <div className="score-item">
            <span className="score-label">OUTPUT</span>
            <span className="score-value output">{formatNumber(sessionStats.totalOutputTokens)}</span>
          </div>
          <div className="score-item">
            <span className="score-label">CACHE</span>
            <span className="score-value cache">{formatNumber(sessionStats.totalCacheTokens)}</span>
          </div>
          <div className="score-item">
            <span className="score-label">COST</span>
            <span className="score-value cost">${sessionStats.totalCost.toFixed(4)}</span>
          </div>
        </div>

        <div className="total-burned">
          <span className="burned-label">TOTAL BURNED</span>
          <span className="burned-value">
            {formatNumber(sessionStats.totalInputTokens + sessionStats.totalOutputTokens)}
          </span>
          <span className="burned-sub">tokens</span>
        </div>
      </div>

      {lastEvent && (
        <div className="last-spin">
          <div className="spin-header">LAST SPIN</div>
          <div className="spin-details">
            <span className="spin-tokens">
              +{formatNumber(lastEvent.data.total_tokens)} tokens
            </span>
            {lastEvent.data.cost_usd !== undefined && lastEvent.data.cost_usd > 0 && (
              <span className="spin-cost">
                -${lastEvent.data.cost_usd.toFixed(4)}
              </span>
            )}
            {lastEvent.data.tool_name && (
              <span className="spin-tool">{lastEvent.data.tool_name}</span>
            )}
          </div>
        </div>
      )}

      <div className="spins-counter">
        <span className="spins-label">SPINS</span>
        <span className="spins-value">{sessionStats.eventCount}</span>
      </div>
    </div>
  );
}
