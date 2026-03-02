# 🎰 Claude Token Slot Machine

Real-time slot machine visualization that shows how many tokens are burned during Claude Code sessions. Each prompt triggers a spin with retro casino aesthetics.

## Architecture

```
Claude Code → Hooks (Stop/PostToolUse) → WebSocket Server → React UI (Slot Machine)
```

## Quick Start

```bash
# Install dependencies
npm install

# Run both server and client
npm run dev
```

- **UI**: http://localhost:5173
- **WebSocket Server**: ws://localhost:3001
- **API**: http://localhost:3001

## Setup Claude Code Integration

Add hooks to your Claude Code settings (`~/.claude/settings.json`):

```json
{
  "hooks": {
    "Stop": [
      {
        "type": "command",
        "command": "/path/to/slots-claude-code/hooks/token-tracker.sh",
        "timeout": 5000
      }
    ],
    "PostToolUse": [
      {
        "type": "command",
        "command": "/path/to/slots-claude-code/hooks/token-tracker.sh",
        "timeout": 5000
      }
    ]
  }
}
```

## API Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/token-event` | Receive token data from Claude Code hooks |
| POST | `/api/demo-spin` | Trigger a demo spin with random tokens |
| GET | `/api/stats` | Get current session statistics |
| POST | `/api/reset` | Reset session counters |
| GET | `/api/scan-sessions` | Scan Claude Code JSONL session files |

## Tech Stack

- **Frontend**: React + TypeScript + Vite
- **Backend**: Node.js + Express + WebSocket
- **Integration**: Claude Code hooks system
- **Style**: Retro casino (neon + pixel art)
