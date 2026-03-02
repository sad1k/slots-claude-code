export interface TokenEvent {
  type: 'token_update' | 'session_start' | 'session_end' | 'tool_use';
  timestamp: string;
  session_id?: string;
  data: {
    input_tokens: number;
    output_tokens: number;
    cache_read_tokens?: number;
    cache_creation_tokens?: number;
    cost_usd?: number;
    total_tokens: number;
    tool_name?: string;
    model?: string;
  };
}

export interface SessionStats {
  totalInputTokens: number;
  totalOutputTokens: number;
  totalCacheTokens: number;
  totalCost: number;
  eventCount: number;
  events: TokenEvent[];
}

export type ReelSymbol = '🔥' | '💰' | '⚡' | '🎰' | '💎' | '🚀' | '🤖' | '🧠';

export interface ReelState {
  symbols: ReelSymbol[];
  currentIndex: number;
  spinning: boolean;
  finalSymbol?: ReelSymbol;
}

export type ConnectionStatus = 'connected' | 'disconnected' | 'connecting';
