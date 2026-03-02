import { WebSocketServer, WebSocket } from 'ws';
import express from 'express';
import { createServer } from 'http';
import { readFileSync, readdirSync, statSync, watchFile } from 'fs';
import { join, resolve } from 'path';
import { homedir } from 'os';

const app = express();
app.use(express.json());

const server = createServer(app);
const wss = new WebSocketServer({ server });

const PORT = Number(process.env.PORT) || 3001;
const clients = new Set<WebSocket>();

// Track session stats
let sessionStats = {
  totalInputTokens: 0,
  totalOutputTokens: 0,
  totalCacheTokens: 0,
  totalCost: 0,
  eventCount: 0,
};

// Broadcast to all connected clients
function broadcast(data: object) {
  const message = JSON.stringify(data);
  for (const client of clients) {
    if (client.readyState === WebSocket.OPEN) {
      client.send(message);
    }
  }
}

// WebSocket connections
wss.on('connection', (ws) => {
  clients.add(ws);
  console.log(`[WS] Client connected (${clients.size} total)`);

  // Send current stats on connect
  ws.send(JSON.stringify({
    type: 'session_stats',
    data: sessionStats,
  }));

  ws.on('close', () => {
    clients.delete(ws);
    console.log(`[WS] Client disconnected (${clients.size} total)`);
  });
});

// POST endpoint for Claude Code hooks
app.post('/api/token-event', (req, res) => {
  const event = req.body;
  console.log('[Hook] Received token event:', JSON.stringify(event).slice(0, 200));

  const inputTokens = event.data?.input_tokens || event.input_tokens || 0;
  const outputTokens = event.data?.output_tokens || event.output_tokens || 0;
  const cacheTokens = (event.data?.cache_read_tokens || event.cache_read_tokens || 0)
    + (event.data?.cache_creation_tokens || event.cache_creation_tokens || 0);
  const costUsd = event.data?.cost_usd || event.cost_usd || 0;
  const totalTokens = inputTokens + outputTokens;

  sessionStats.totalInputTokens += inputTokens;
  sessionStats.totalOutputTokens += outputTokens;
  sessionStats.totalCacheTokens += cacheTokens;
  sessionStats.totalCost += costUsd;
  sessionStats.eventCount += 1;

  const tokenEvent = {
    type: 'token_update',
    timestamp: new Date().toISOString(),
    data: {
      input_tokens: inputTokens,
      output_tokens: outputTokens,
      cache_read_tokens: event.data?.cache_read_tokens || event.cache_read_tokens || 0,
      cache_creation_tokens: event.data?.cache_creation_tokens || event.cache_creation_tokens || 0,
      cost_usd: costUsd,
      total_tokens: totalTokens,
      tool_name: event.tool_name || event.data?.tool_name,
      model: event.model || event.data?.model,
    },
    session_stats: sessionStats,
  };

  broadcast(tokenEvent);
  res.json({ ok: true });
});

// POST endpoint for simulating spins (demo mode)
app.post('/api/demo-spin', (_req, res) => {
  const fakeTokens = Math.floor(Math.random() * 5000) + 500;
  const inputTokens = Math.floor(fakeTokens * 0.7);
  const outputTokens = fakeTokens - inputTokens;
  const costUsd = fakeTokens * 0.000015;

  sessionStats.totalInputTokens += inputTokens;
  sessionStats.totalOutputTokens += outputTokens;
  sessionStats.totalCost += costUsd;
  sessionStats.eventCount += 1;

  const tokenEvent = {
    type: 'token_update',
    timestamp: new Date().toISOString(),
    data: {
      input_tokens: inputTokens,
      output_tokens: outputTokens,
      cache_read_tokens: 0,
      cache_creation_tokens: 0,
      cost_usd: costUsd,
      total_tokens: fakeTokens,
      tool_name: 'demo',
      model: 'claude-opus-4-6',
    },
    session_stats: sessionStats,
  };

  broadcast(tokenEvent);
  res.json({ ok: true, event: tokenEvent });
});

// GET endpoint for current stats
app.get('/api/stats', (_req, res) => {
  res.json(sessionStats);
});

// POST endpoint to reset stats
app.post('/api/reset', (_req, res) => {
  sessionStats = {
    totalInputTokens: 0,
    totalOutputTokens: 0,
    totalCacheTokens: 0,
    totalCost: 0,
    eventCount: 0,
  };
  broadcast({ type: 'session_reset', data: sessionStats });
  res.json({ ok: true });
});

// Scan Claude Code JSONL session files for historical data
app.get('/api/scan-sessions', (_req, res) => {
  try {
    const claudeDir = join(homedir(), '.claude', 'projects');
    const stats = scanSessionFiles(claudeDir);
    res.json(stats);
  } catch (err) {
    res.json({ error: 'Could not scan sessions', details: String(err) });
  }
});

function scanSessionFiles(dir: string): object {
  let totalInput = 0;
  let totalOutput = 0;
  let totalCost = 0;
  let fileCount = 0;

  try {
    const entries = readdirSync(dir, { recursive: true }) as string[];
    for (const entry of entries) {
      const fullPath = resolve(dir, entry);
      if (!fullPath.endsWith('.jsonl')) continue;
      try {
        const stat = statSync(fullPath);
        if (stat.size > 10_000_000) continue; // Skip files > 10MB
        const content = readFileSync(fullPath, 'utf-8');
        const lines = content.split('\n').filter(Boolean);
        for (const line of lines) {
          try {
            const obj = JSON.parse(line);
            if (obj.usage || obj.costUSD || obj.input_tokens) {
              totalInput += obj.usage?.input_tokens || obj.input_tokens || 0;
              totalOutput += obj.usage?.output_tokens || obj.output_tokens || 0;
              totalCost += obj.costUSD || obj.cost_usd || 0;
            }
          } catch { /* skip bad lines */ }
        }
        fileCount++;
      } catch { /* skip unreadable files */ }
    }
  } catch { /* dir not found */ }

  return { totalInput, totalOutput, totalCost, fileCount };
}

server.listen(PORT, () => {
  console.log(`
╔══════════════════════════════════════════════╗
║   🎰 Slot Machine Token Server              ║
║   WebSocket: ws://localhost:${PORT}             ║
║   HTTP API:  http://localhost:${PORT}            ║
║                                              ║
║   Endpoints:                                 ║
║   POST /api/token-event  - Hook receiver     ║
║   POST /api/demo-spin    - Demo mode         ║
║   GET  /api/stats        - Current stats     ║
║   POST /api/reset        - Reset session     ║
║   GET  /api/scan-sessions - Scan JSONL files ║
╚══════════════════════════════════════════════╝
  `);
});
