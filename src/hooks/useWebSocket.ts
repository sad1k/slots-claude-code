import { useEffect, useRef, useState, useCallback } from 'react';
import type { TokenEvent, SessionStats, ConnectionStatus } from '../types/tokens';

const WS_URL = import.meta.env.VITE_WS_URL || 'ws://localhost:3001';
const RECONNECT_DELAY = 2000;
const MAX_RECONNECT_ATTEMPTS = 10;

export function useWebSocket() {
  const wsRef = useRef<WebSocket | null>(null);
  const reconnectAttempts = useRef(0);
  const reconnectTimer = useRef<ReturnType<typeof setTimeout>>();

  const [status, setStatus] = useState<ConnectionStatus>('disconnected');
  const [lastEvent, setLastEvent] = useState<TokenEvent | null>(null);
  const [sessionStats, setSessionStats] = useState<SessionStats>({
    totalInputTokens: 0,
    totalOutputTokens: 0,
    totalCacheTokens: 0,
    totalCost: 0,
    eventCount: 0,
    events: [],
  });

  const connect = useCallback(() => {
    if (wsRef.current?.readyState === WebSocket.OPEN) return;

    setStatus('connecting');

    try {
      const ws = new WebSocket(WS_URL);
      wsRef.current = ws;

      ws.onopen = () => {
        setStatus('connected');
        reconnectAttempts.current = 0;
        console.log('[WS] Connected to token server');
      };

      ws.onmessage = (event) => {
        try {
          const data = JSON.parse(event.data);

          if (data.type === 'token_update') {
            const tokenEvent: TokenEvent = {
              type: 'token_update',
              timestamp: data.timestamp,
              session_id: data.session_id,
              data: data.data,
            };

            setLastEvent(tokenEvent);
            setSessionStats((prev) => ({
              totalInputTokens: data.session_stats?.totalInputTokens ?? prev.totalInputTokens + data.data.input_tokens,
              totalOutputTokens: data.session_stats?.totalOutputTokens ?? prev.totalOutputTokens + data.data.output_tokens,
              totalCacheTokens: data.session_stats?.totalCacheTokens ?? prev.totalCacheTokens + (data.data.cache_read_tokens || 0),
              totalCost: data.session_stats?.totalCost ?? prev.totalCost + (data.data.cost_usd || 0),
              eventCount: data.session_stats?.eventCount ?? prev.eventCount + 1,
              events: [...prev.events.slice(-49), tokenEvent],
            }));
          } else if (data.type === 'session_stats') {
            setSessionStats((prev) => ({
              ...prev,
              ...data.data,
            }));
          } else if (data.type === 'session_reset') {
            setSessionStats({
              totalInputTokens: 0,
              totalOutputTokens: 0,
              totalCacheTokens: 0,
              totalCost: 0,
              eventCount: 0,
              events: [],
            });
          }
        } catch (err) {
          console.error('[WS] Parse error:', err);
        }
      };

      ws.onclose = () => {
        setStatus('disconnected');
        wsRef.current = null;

        if (reconnectAttempts.current < MAX_RECONNECT_ATTEMPTS) {
          const delay = RECONNECT_DELAY * Math.pow(1.5, reconnectAttempts.current);
          reconnectAttempts.current++;
          console.log(`[WS] Reconnecting in ${delay}ms (attempt ${reconnectAttempts.current})`);
          reconnectTimer.current = setTimeout(connect, delay);
        }
      };

      ws.onerror = () => {
        ws.close();
      };
    } catch {
      setStatus('disconnected');
    }
  }, []);

  const disconnect = useCallback(() => {
    if (reconnectTimer.current) {
      clearTimeout(reconnectTimer.current);
    }
    reconnectAttempts.current = MAX_RECONNECT_ATTEMPTS;
    wsRef.current?.close();
  }, []);

  useEffect(() => {
    connect();
    return () => {
      disconnect();
    };
  }, [connect, disconnect]);

  return { status, lastEvent, sessionStats, connect, disconnect };
}
