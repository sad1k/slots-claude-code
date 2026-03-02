#!/bin/bash
# Claude Code Hook: Token Tracker
# This hook captures token usage data from Claude Code events
# and sends it to the Slot Machine WebSocket server.
#
# Setup: Add to your .claude/settings.json:
# {
#   "hooks": {
#     "Stop": [
#       {
#         "type": "command",
#         "command": "/path/to/hooks/token-tracker.sh"
#       }
#     ]
#   }
# }

SERVER_URL="${SLOT_MACHINE_SERVER:-http://localhost:3001}"

# Read stdin (Claude Code passes JSON context via stdin)
INPUT=$(cat)

# Extract token usage from the hook context
INPUT_TOKENS=$(echo "$INPUT" | jq -r '.usage.input_tokens // .input_tokens // 0' 2>/dev/null)
OUTPUT_TOKENS=$(echo "$INPUT" | jq -r '.usage.output_tokens // .output_tokens // 0' 2>/dev/null)
CACHE_READ=$(echo "$INPUT" | jq -r '.usage.cache_read_tokens // .cache_read_tokens // 0' 2>/dev/null)
CACHE_CREATE=$(echo "$INPUT" | jq -r '.usage.cache_creation_tokens // .cache_creation_tokens // 0' 2>/dev/null)
COST_USD=$(echo "$INPUT" | jq -r '.costUSD // .cost_usd // 0' 2>/dev/null)
MODEL=$(echo "$INPUT" | jq -r '.model // "unknown"' 2>/dev/null)
TOOL_NAME=$(echo "$INPUT" | jq -r '.tool_name // .tool // "prompt"' 2>/dev/null)
SESSION_ID=$(echo "$INPUT" | jq -r '.session_id // "unknown"' 2>/dev/null)

TOTAL_TOKENS=$((INPUT_TOKENS + OUTPUT_TOKENS))

# Only send if we have actual token data
if [ "$TOTAL_TOKENS" -gt 0 ] 2>/dev/null; then
  curl -s -X POST "$SERVER_URL/api/token-event" \
    -H "Content-Type: application/json" \
    -d "{
      \"type\": \"token_update\",
      \"session_id\": \"$SESSION_ID\",
      \"data\": {
        \"input_tokens\": $INPUT_TOKENS,
        \"output_tokens\": $OUTPUT_TOKENS,
        \"cache_read_tokens\": $CACHE_READ,
        \"cache_creation_tokens\": $CACHE_CREATE,
        \"cost_usd\": $COST_USD,
        \"total_tokens\": $TOTAL_TOKENS,
        \"tool_name\": \"$TOOL_NAME\",
        \"model\": \"$MODEL\"
      }
    }" > /dev/null 2>&1 &
fi

# Exit successfully so we don't block Claude Code
exit 0
